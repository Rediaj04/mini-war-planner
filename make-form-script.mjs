import fs from 'node:fs/promises';

const raw = await fs.readFile('app/data.js', 'utf8');
const data = JSON.parse(raw.replace(/^window\.MW_DATA\s*=\s*/, '').replace(/;\s*$/, ''));
const inf = data.influence || {};
const isAura = b => !!inf[b.name] || b.radius != null;
const unknown = data.buildings.filter(b => b.sizeKind === 'unknown');
const auras = unknown.filter(isAura).sort((a, b) => (inf[a.name]?.r || 0) - (inf[b.name]?.r || 0) || a.name.localeCompare(b.name));
const others = unknown.filter(b => !isAura(b)).sort((a, b) => a.group.localeCompare(b.group) || a.name.localeCompare(b.name));
const names = [...auras, ...others].map(b => b.name);
const q = s => "'" + String(s).replace(/\\/g, '\\\\').replace(/'/g, "\\'") + "'";

const code = `function createMiniWarForm() {
  var form = FormApp.create('Mini War Planner - Statue & building size report');
  form.setDescription('I am building a free base planner for Mini War: https://mini-war-planner.pages.dev\\n\\nI am missing the footprint size (W x H in tiles) of some statues and buildings. Please only report what you checked with the in-game hammer (or a screenshot). Memory guesses are welcome too, but mark them as guesses.\\n\\nThanks! Your name will be credited in the planner.');
  form.setCollectEmail(false);
  form.setLimitOneResponsePerUser(false);
  form.addTextItem().setTitle('Discord username').setRequired(true);
  var names = [
    ${names.map(q).join(',\n    ')}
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
`;
await fs.writeFile('crear-form.gs', code, 'utf8');
console.log('crear-form.gs', code.length, 'bytes ·', names.length, 'opciones');
