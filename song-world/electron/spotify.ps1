# Reads what Spotify is playing from Windows' media controls and prints one JSON line per update.
# Needs Windows PowerShell 5.1 (built into Windows 10 and 11), not PowerShell 7.
param([int]$ParentId = 0)
$ErrorActionPreference = 'Stop'
$out = New-Object System.IO.StreamWriter([Console]::OpenStandardOutput(), (New-Object System.Text.UTF8Encoding($false)))
$out.AutoFlush = $true
function Say($o) { $out.WriteLine((ConvertTo-Json $o -Compress)) }

try {
  Add-Type -AssemblyName System.Runtime.WindowsRuntime
  $null = [Windows.Media.Control.GlobalSystemMediaTransportControlsSessionManager, Windows.Media.Control, ContentType = WindowsRuntime]
  $null = [Windows.Storage.Streams.IRandomAccessStreamWithContentType, Windows.Storage.Streams, ContentType = WindowsRuntime]
  $asTask = ([System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object {
      $_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation`1' })[0]
  function Await($op, $type) {
    $task = $asTask.MakeGenericMethod($type).Invoke($null, @($op))
    if (-not $task.Wait(4000)) { throw 'Windows did not answer in time' }
    $task.Result
  }
  $Manager = [Windows.Media.Control.GlobalSystemMediaTransportControlsSessionManager]
  $Props = [Windows.Media.Control.GlobalSystemMediaTransportControlsSessionMediaProperties]
  $manager = Await ($Manager::RequestAsync()) $Manager
} catch {
  Say @{ type = 'error'; message = "$_" }
  exit 1
}

function Read-Art($p) {
  if ($null -eq $p.Thumbnail) { return $null }
  $s = Await ($p.Thumbnail.OpenReadAsync()) ([Windows.Storage.Streams.IRandomAccessStreamWithContentType])
  $in = [System.IO.WindowsRuntimeStreamExtensions]::AsStreamForRead($s)
  $mem = New-Object System.IO.MemoryStream
  $in.CopyTo($mem); $in.Dispose()
  @{ mime = $s.ContentType; data = [Convert]::ToBase64String($mem.ToArray()) }
}

$artFor = ''; $seen = ''; $seenAt = [DateTimeOffset]::UtcNow
while ($true) {
  if ($ParentId -and -not (Get-Process -Id $ParentId -ErrorAction SilentlyContinue)) { exit 0 }
  try {
    $s = $manager.GetSessions() | Where-Object { $_.SourceAppUserModelId -match 'spotify' } | Select-Object -First 1
    if ($null -eq $s) {
      Say @{ type = 'state'; title = '' }
    } else {
      $p = Await ($s.TryGetMediaPropertiesAsync()) $Props
      $t = $s.GetTimelineProperties()
      $playing = "$($s.GetPlaybackInfo().PlaybackStatus)" -eq 'Playing'
      $now = [DateTimeOffset]::UtcNow
      $at = $t.LastUpdatedTime.ToUniversalTime()
      if (-not $playing -or $at.Year -lt 2000 -or $at -gt $now) { $at = $now }
      $id = "$($p.Artist)|$($p.Title)|$($p.AlbumTitle)"
      if ($id -ne $seen) { $seen = $id; $seenAt = $now }
      Say @{ type = 'state'; id = $id; title = "$($p.Title)"; artist = "$($p.Artist)"; album = "$($p.AlbumTitle)"; playing = $playing
        position = $t.Position.TotalSeconds; duration = ($t.EndTime - $t.StartTime).TotalSeconds; at = $at.ToUnixTimeMilliseconds() }
      # The picture can lag behind the title for a moment, so wait before reading it.
      if ($id -ne $artFor -and $p.Title -and ($now - $seenAt).TotalMilliseconds -gt 500) {
        $artFor = $id
        $a = $null; try { $a = Read-Art $p } catch { Say @{ type = 'error'; message = "Cover: $_" } }
        if ($a) { Say @{ type = 'art'; id = $id; mime = $a.mime; data = $a.data } } else { Say @{ type = 'art'; id = $id; data = $null } }
      }
    }
  } catch { Say @{ type = 'error'; message = "$_" } }
  Start-Sleep -Milliseconds 400
}
