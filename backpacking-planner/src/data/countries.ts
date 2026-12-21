/** Country facts used across the app. rate = local units per EUR, planning values only. */
export interface Country { name:string; lang:string; cur:string; schengen:boolean; plug:string; police:string; hi:string; hiUrl:string; water:string; tip:string; scam:string; transit:string; hello:string }
const c=(name:string,lang:string,cur:string,schengen:boolean,plug:string,police:string,hi:string,hiUrl:string,water:string,tip:string,scam:string,transit:string,hello:string):Country=>({name,lang,cur,schengen,plug,police,hi,hiUrl,water,tip,scam,transit,hello});
export const COUNTRIES:Record<string,Country>={
DE:c('Germany','German','EUR',true,'C / F','110','DJH Jugendherbergen','https://www.jugendherberge.de/en/','Safe','Round up or 5–10%','Fake petition signers near big stations','Validate paper tickets before boarding; checks are frequent','Hallo / Danke'),
NL:c('Netherlands','Dutch','EUR',true,'C / F','112','Stayokay','https://www.stayokay.com/en','Safe','Round up','Fake police asking for wallets','Tap in and out with a contactless card','Hallo / Dank je'),
BE:c('Belgium','Dutch, French, German','EUR',true,'C / E','101','Vlaamse Jeugdherbergen','https://www.jeugdherbergen.be/en','Safe','Not expected','Distraction thefts at Brussels-Midi','Buy tickets before boarding','Hallo / Dank u'),
FR:c('France','French','EUR',true,'C / E','17','HI France','https://www.hifrance.org/en/','Safe','Service included','Gold ring, bracelet and petition tricks in Paris','Keep your ticket until you leave the station','Bonjour / Merci'),
GB:c('United Kingdom','English','GBP',false,'G','999','YHA England & Wales / Hostelling Scotland','https://www.yha.org.uk/','Safe','10–12% in restaurants','Phone snatching by bike or moped in London','Tap in and out with the same card','Hello / Thanks'),
DK:c('Denmark','Danish','DKK',true,'C / F / K','112','Danhostel','https://www.danhostel.dk/en','Safe','Not expected','Shell games on Strøget','Check in with a ticket before boarding','Hej / Tak'),
SE:c('Sweden','Swedish','SEK',true,'C / F','112','STF','https://www.swedishtouristassociation.com/','Safe','Round up','Unlicensed taxis with huge fares','Tap a contactless card','Hej / Tack'),
NO:c('Norway','Norwegian','NOK',true,'C / F','112','HI Norway','https://www.hihostels.no/en','Safe','Not expected','Very few; watch bags at Oslo S','Buy in the app before boarding','Hei / Takk'),
FI:c('Finland','Finnish, Swedish','EUR',true,'C / F','112','HI Finland','https://www.hihostels.com/destinations/fi/hostels','Safe','Not expected','Very few','Buy before boarding','Moi / Kiitos'),
EE:c('Estonia','Estonian','EUR',true,'C / F','112','HI Estonia','https://www.hihostels.com/','Safe','About 10%','Inflated Old Town bar bills','Tap a contactless card','Tere / Aitäh'),
LV:c('Latvia','Latvian','EUR',true,'C / F','112','HI Latvia','https://www.hihostels.com/','Safe','About 10%','Bar invitations with huge bills','Buy before boarding','Sveiki / Paldies'),
LT:c('Lithuania','Lithuanian','EUR',true,'C / F','112','HI Lithuania','https://www.hihostels.com/','Safe','About 10%','Unofficial airport taxis','Tap a contactless card','Labas / Ačiū'),
PL:c('Poland','Polish','PLN',true,'C / E','112','PTSM youth hostels','https://www.ptsm.org.pl/','Safe','About 10%','Bad-rate exchange kiosks','Validate paper tickets on board','Cześć / Dziękuję'),
CZ:c('Czechia','Czech','CZK',true,'C / E','158','HI Czech Republic','https://www.hihostels.com/','Safe','About 10%','Street money changers and poor-rate kiosks','Stamp paper tickets; plain-clothes inspectors carry badges','Ahoj / Děkuji'),
AT:c('Austria','German','EUR',true,'C / F','133','ÖJHV / ÖJHW','https://www.oejhv.at/en/','Safe','5–10%','Costumed concert ticket sellers in Vienna','Validate paper tickets','Servus / Danke'),
HU:c('Hungary','Hungarian','HUF',true,'C / F','107','HI Hungary','https://www.hihostels.com/','Safe','10–12%, check it is not already added','Bars without price lists; street taxis','Validate paper tickets at the machine','Szia / Köszönöm'),
SI:c('Slovenia','Slovene','EUR',true,'C / F','113','HI Slovenia','https://www.youth-hostel.si/','Safe','Round up','Few','Buses use the Urbana card in Ljubljana','Živjo / Hvala'),
HR:c('Croatia','Croatian','EUR',true,'C / F','192','HI Croatia','https://www.hfhs.hr/en','Safe','Round up or 10%','Restaurants without price lists on the coast','Buy bus tickets at kiosks','Bok / Hvala'),
CH:c('Switzerland','German, French, Italian','CHF',true,'C / J','117','Swiss Youth Hostels','https://www.youthhostel.ch/en/','Safe','Included','Few','Tickets are checked often; no buying on board','Grüezi / Merci'),
IT:c('Italy','Italian','EUR',true,'C / F / L','113','AIG youth hostels','https://www.aighostels.it/','Safe','Coperto charge instead of tips','Rose sellers, bracelet tricks, fake helpers at ticket machines','Validate regional paper tickets before boarding','Ciao / Grazie'),
ES:c('Spain','Spanish','EUR',true,'C / F','091','REAJ','https://www.reaj.com/','Safe','Small change','Skilled pickpockets in Barcelona and Madrid','Keep your ticket to exit','Hola / Gracias'),
PT:c('Portugal','Portuguese','EUR',true,'C / F','112','Pousadas de Juventude','https://www.pousadasjuventude.pt/en/','Safe','Round up','Table snacks you did not order cost extra; send them back','Tap or load a Navegante / Andante card','Olá / Obrigado·a'),
};
