// Plain-language account of each timeline step. Facts must match the claims and their sources.
export const terms = {
  emissions: ['Emissions', 'The gases and particles that leave a car’s exhaust. The law limits how much of certain pollutants a car may release.', 'epaSet'],
  nox: ['NOx (nitrogen oxides)', 'Pollutant gases that contribute to smog and soot and can aggravate breathing illnesses such as asthma.', 'epaSet'],
  defeat: ['Defeat device', 'Anything that bypasses or disables part of a car’s pollution controls. Here it was software, not a physical gadget.', 'epaTime'],
  nov: ['Notice of violation', 'A regulator’s formal statement that it believes the law was broken. It is not a court ruling.', 'epaTime'],
  civil: ['Civil case and settlement', 'A civil case seeks payments or fixes rather than criminal punishment. A settlement resolves it by agreement.', 'epaSet'],
  plea: ['Guilty plea', 'The defendant formally accepts the charges instead of going to trial.', 'dojPlea'],
  charge: ['Charge or indictment', 'A formal accusation. The person is presumed innocent unless proven guilty.', 'dojPlea'],
  suspended: ['Suspended sentence', 'A prison term that is not served unless its conditions are broken.', 'apStadler'],
};
const s = (parties, explain, text) => ({ parties, explain, text });
export const story = {
  'wvu-study': s(['wvu', 'icct', 'vw', 'carb', 'epa'], ['emissions', 'nox'], 'A study commissioned by the International Council on Clean Transportation and published by West Virginia University found that some Volkswagen diesels released far more NOx on the road than in standard laboratory tests. California’s regulator, working with EPA, then began questioning Volkswagen about the gap.'),
  nov1: s(['epa', 'vw', 'audi', 'vwgoa', 'defeat', 'eng20', 'nox'], ['nov', 'defeat'], 'EPA issued a notice of violation to Volkswagen AG, Audi and Volkswagen Group of America. It alleged that 2.0 litre diesel cars had software that detected emissions testing and turned full pollution controls on only during the test. In normal driving, EPA said, NOx could reach 40 times the standard.'),
  nov2: s(['epa', 'porsche', 'vw', 'audi', 'eng30', 'defeat'], ['nov'], 'EPA issued a second notice, this time covering certain model year 2014–2016 3.0 litre diesel cars and SUVs from Volkswagen, Audi and Porsche. EPA said these emitted up to nine times more pollution than the standards allow.'),
  adm30: s(['vw', 'epa', 'defeat', 'eng30'], ['defeat'], 'Volkswagen officials told EPA that the defeat device had been present in all of its US 3.0 litre diesel models since 2009, widening the problem beyond the models named in the second notice.'),
  complaint: s(['doj', 'epa', 'vw', 'audi', 'porsche', 'vwgoa'], ['civil'], 'The Department of Justice filed a civil complaint for EPA against Volkswagen, Audi, Porsche and related US companies, alleging breaches of the Clean Air Act, the main US air pollution law.'),
  s20: s(['vw', 'civil', 'ndca', 'trust', 'electrify', 'vwgoa', 'eng20'], ['civil', 'emissions'], 'A court-approved settlement for 2.0 litre cars took effect. Volkswagen had to buy back or modify at least 85 percent of them, fund a $2.7 billion trust for projects that offset the extra pollution, and invest $2 billion in zero-emission vehicles. Electrify America was created to carry out that investment.'),
  pleadeal: s(['vw', 'doj', 'plea', 'defeat', 'schmidt', 'peter', 'dorenkamp', 'edmi'], ['plea', 'charge'], 'Volkswagen agreed to plead guilty to three felonies: conspiracy, obstruction of justice for destroying documents, and importing cars using false statements. The agreed criminal penalty was $2.8 billion. The same day, six executives and employees were indicted; those charges against individuals were accusations.'),
  'fine-us': s(['edmi', 'vw', 'plea'], ['plea'], 'The federal court in Detroit ordered Volkswagen to pay the $2.8 billion criminal penalty. This is the same money agreed in January, not an additional amount.'),
  'liang-s': s(['liang', 'edmi'], ['defeat'], 'James Liang, a Volkswagen engineer, was sentenced to 40 months in prison, followed by supervised release, and ordered to pay $200,000.'),
  'schmidt-s': s(['schmidt', 'edmi', 'doj'], ['charge'], 'Oliver Schmidt, who had run Volkswagen’s environment and engineering office in Michigan, was sentenced to 84 months in prison and ordered to pay $400,000.'),
  'wk-charge': s(['winterkorn', 'doj', 'defeat'], ['charge'], 'US prosecutors charged former Volkswagen chief Martin Winterkorn with conspiracy and wire fraud. The indictment alleges he was told about the cheating in May 2014 and July 2015. He has denied wrongdoing, and no verdict was found in the sources used here.'),
  'de-fine': s(['bsprosec', 'vw', 'define'], [], 'Prosecutors in Braunschweig, Germany, fined Volkswagen AG €1 billion.'),
  'audi-fine': s(['munich', 'audi', 'audifine'], [], 'Prosecutors in Munich fined Audi €800 million, saying failures of oversight allowed cars that broke emissions limits to be sold.'),
  stadler: s(['stadler', 'audi', 'munich'], ['suspended'], 'A Munich court convicted former Audi chief executive Rupert Stadler of fraud. He received a suspended sentence of 21 months and a fine of €1.1 million.'),
  'de-hadler': s(['bscourt', 'hadler', 'jelden', 'neusser', 'vw'], ['suspended', 'defeat'], 'A court in Braunschweig convicted four former Volkswagen managers of fraud. Some received prison terms and others suspended sentences. The verdicts could be appealed, and their final status was not checked.'),
};
