function createMiniWarForm() {
  var form = FormApp.create('Mini War Planner - Statue & building size report');
  form.setDescription('I am building a free base planner for Mini War: https://mini-war-planner.pages.dev\n\nI am missing the footprint size (W x H in tiles) of some statues and buildings. Please only report what you checked with the in-game hammer (or a screenshot). Memory guesses are welcome too, but mark them as guesses.\n\nThanks! Your name will be credited in the planner.');
  form.setCollectEmail(false);
  form.setLimitOneResponsePerUser(false);
  form.addTextItem().setTitle('Discord username').setRequired(true);
  var names = [
    'Storage Center',
    'Worker Statue',
    'Golden Pumpkin Boss Statue',
    'Silver Pumpkin Boss Statue',
    'Helicopter Statue',
    'Manager Statue',
    'Minigun Statue',
    'Soldier Statue',
    'Tank Statue',
    'Golden Halloween Statue',
    'Halloween Statue',
    'Silver Halloween Statue',
    'Super Worker Statue',
    'Worker Statue V2',
    'Anomaly Laboratory',
    'Big Magnet',
    'Drone Research Station',
    'UFO Research Lab',
    'Logistics Center',
    'Alien Statue',
    'Billboard',
    'Construction Yard',
    'Ferris Wheel',
    'Fireworks Barrel',
    'Flag Pole',
    'Gem Mine',
    'Player Statue',
    'Reflector',
    'Research Booster',
    'Transport Pad',
    'Upgraded Workshop',
    'Fusion Generator',
    'Anomaly Rocket Hangar',
    'Apocalypse Construction Yard',
    'Apocalypse Mega Cannon Hangar',
    'Apocalypse Reinforcements Center',
    'Arctic Carrier Hangar',
    'Arctic Mech Factory',
    'Arctic Rocket Base',
    'Christmas Tank',
    'Halloween Spider Base',
    'Nuclear Mech Yard',
    'Polar Spider Base',
    'Pumpkin Boss Facility',
    'Siege Titan Cannon',
    'Super Tank Hangar',
    'Winter Artillery Depot',
    'Winter Garrison',
    'Winter Heavy Airfield',
    'Winter Heavy Hangar',
    'Winter Heavy Helipad',
    'Winter Jet Hangar',
    'Winter Scooter Hangar',
    'Winter Small Hangar',
    'Anomaly Builder Workshop',
    'Builder Control',
    'Clans Hub',
    'Colossus Workshop',
    'Command Center',
    'Drone Hub',
    'General Residence',
    'Saluting Statue',
    'Shopping Center',
    'Statue',
    'Titan Workshop',
    'Workshop'
  ];
  form.addListItem().setTitle('Statue or building').setChoiceValues(names).setRequired(true);
  form.addTextItem().setTitle('Width (tiles)').setHelpText('Number, e.g. 4').setRequired(true);
  form.addTextItem().setTitle('Height (tiles)').setHelpText('Number, e.g. 4').setRequired(true);
  form.addMultipleChoiceItem().setTitle('How did you check it?').setChoiceValues(['Hammer in-game', 'Screenshot', 'From memory (guess)']).setRequired(true);
  form.addTextItem().setTitle('Screenshot link (optional)').setHelpText('Upload to imgur/Discord and paste the link.');
  form.addMultipleChoiceItem().setTitle('Soldier Statue damage bonus').setChoiceValues(['+10%', '+20%', 'Not sure']);
  form.addMultipleChoiceItem().setTitle('Worker Statue effect').setChoiceValues(['+10% speed', '-10% production time', 'Not sure']);
  form.addParagraphTextItem().setTitle('Notes');
  var sheet = SpreadsheetApp.create('Mini War Planner - Size responses');
  form.setDestination(FormApp.DestinationType.SPREADSHEET, sheet.getId());
  Logger.log('FORM: ' + form.getPublishedUrl());
  Logger.log('EDIT: ' + form.getEditUrl());
  Logger.log('SHEET: ' + sheet.getUrl());
}
