import type { Pose } from './voice-scene';

export interface Source {
  readonly id: string;
  readonly text: string;
  readonly title: string;
  readonly where: string;
  readonly url: string;
  /** What kind of evidence it is, in plain words. */
  readonly kind: string;
}

const doi = (id: string): string => `https://doi.org/${id}`;
const pubmed = (id: number): string => `https://pubmed.ncbi.nlm.nih.gov/${id}/`;

export const SOURCES = [
  { id: 'diaphragm', text: 'Bains, Kashyap and Lappin, 2023.', title: 'Anatomy, Thorax: Diaphragm', where: 'StatPearls', url: pubmed(30137842), kind: 'Medical textbook chapter' },
  { id: 'diaphragm-rim', text: 'Kokatnur, Vashisht and Rudrappa, 2024.', title: 'Diaphragm Disorders', where: 'StatPearls', url: pubmed(29262242), kind: 'Medical textbook chapter' },
  { id: 'control', text: 'Colebatch and others, 1991.', title: 'Regional cerebral blood flow during volitional breathing in man', where: 'Journal of Physiology 443', url: doi('10.1113/jphysiol.1991.sp018824'), kind: 'Brain scans of 6 men' },
  { id: 'both-ways', text: 'Lefaucheur and Lofaso, 2002.', title: 'Diaphragmatic silent period to transcranial magnetic cortical stimulation', where: 'Experimental Brain Research 146(3)', url: doi('10.1007/s00221-002-1197-3'), kind: 'Muscle recordings of 6 people' },
  { id: 'cords', text: 'Saran, Georgakopoulos and Bordoni, 2023.', title: 'Anatomy, Head and Neck, Larynx Vocal Cords', where: 'StatPearls', url: pubmed(30570963), kind: 'Medical textbook chapter' },
  { id: 'jumps', text: 'Traser and others, 2020.', title: 'Respiratory kinematics and the regulation of subglottic pressure for phonation of pitch jumps', where: 'PLoS One 15(12)', url: doi('10.1371/journal.pone.0244539'), kind: 'MRI films of 7 professional singers' },
  { id: 'gravity', text: 'Traser and others, 2021.', title: 'The influence of gravity on respiratory kinematics during phonation measured by dynamic magnetic resonance imaging', where: 'Scientific Reports 11', url: doi('10.1038/s41598-021-02152-y'), kind: 'MRI films of 8 singers' },
  { id: 'breath-review', text: 'Jin and Ryu, 2026.', title: 'Rethinking Breath Management in Voice Pedagogy', where: 'Journal of Voice', url: doi('10.1016/j.jvoice.2026.06.042'), kind: 'Review of breathing research' },
  { id: 'fry', text: 'Blomgren, Chen, Ng and Gilbert, 1998.', title: 'Acoustic, aerodynamic, physiologic, and perceptual properties of modal and vocal fry registers', where: 'Journal of the Acoustical Society of America 103(5)', url: doi('10.1121/1.422785'), kind: 'Measurements of 20 speakers' },
  { id: 'highspeed', text: 'Lee and others, 2025.', title: 'Analysis and Categorization of Various Types of Vocal Distortion in Rock, Metal, Pop Styles, and Throat Singing Observed by High-Speed Digital Imaging', where: 'Journal of Voice', url: doi('10.1016/j.jvoice.2024.11.041'), kind: 'High-speed throat films of 6 singers' },
  { id: 'effects', text: 'Aaen, McGlashan and Sadolin, 2020.', title: 'Laryngostroboscopic Exploration of Rough Vocal Effects in Singing', where: 'Journal of Voice 34(1)', url: doi('10.1016/j.jvoice.2017.12.020'), kind: 'Throat films of 20 singers' },
  { id: 'growl-air', text: 'Guzman and others, 2019.', title: 'Aerodynamic Characteristics of Growl Voice and Reinforced Falsetto in Metal Singing', where: 'Journal of Voice 33(5)', url: doi('10.1016/j.jvoice.2018.04.022'), kind: 'Air measurements of 23 metal singers' },
  { id: 'false-air', text: 'Warner and Johnson, 2026.', title: 'Increased Respiratory Drive in Sustained Ventricular Vocal Fold Phonation', where: 'Journal of Voice', url: doi('10.1016/j.jvoice.2026.03.035'), kind: 'Air measurements of 1 singer' },
  { id: 'shape', text: 'Traser and others, 2026.', title: 'Vocal tract configuration and acoustic transfer characteristics in mechanisms of extreme vocal styles', where: 'Journal of the Acoustical Society of America 160(2)', url: doi('10.1121/10.0044898'), kind: 'MRI scans of 1 singer' },
  { id: 'scream-film', text: 'Traser and others, 2025.', title: 'In vivo insights into irregular voice production as a complex nonlinear system: a case study', where: 'Journal of the Royal Society Interface 22(229)', url: doi('10.1098/rsif.2025.0086'), kind: 'High-speed throat films of 1 metal singer' },
  { id: 'lyrics', text: 'Olsen, Thompson and Giblin, 2018.', title: 'Listener Expertise Enhances Intelligibility of Vocalizations in Death Metal Music', where: 'Music Perception 35(5)', url: doi('10.1525/mp.2018.35.5.527'), kind: 'Listening test with 64 people' },
  { id: 'years', text: 'Aaen and others, 2024.', title: 'Extreme Vocals: A Retrospective Longitudinal Study of Vocal Health in 20 Professional Singers', where: 'Journal of Voice 38(6)', url: doi('10.1016/j.jvoice.2022.05.002'), kind: '20 professionals examined twice, 14 years apart' },
  { id: 'rock', text: 'Guzman and others, 2013.', title: 'Laryngoscopic, Acoustic, Perceptual, and Functional Assessment of Voice in Rock Singers', where: 'Folia Phoniatrica et Logopaedica 65(5)', url: doi('10.1159/000357707'), kind: 'Exams of 21 rock and 18 pop singers' },
  { id: 'angry', text: 'Perta and others, 2026.', title: 'MRI and acoustic study of angry screaming versus trained belting with vocal health implications', where: 'JASA Express Letters 6(6)', url: doi('10.1121/10.0044161'), kind: 'MRI scans of 1 person' },
  { id: 'water', text: 'Alves and others, 2019.', title: 'The Effect of Hydration on Voice Quality in Adults: A Systematic Review', where: 'Journal of Voice 33(1)', url: doi('10.1016/j.jvoice.2017.10.001'), kind: 'Review of 10 years of studies' },
  { id: 'hoarse', text: 'Stachler and others, 2018.', title: 'Clinical Practice Guideline: Hoarseness (Dysphonia) (Update)', where: 'Otolaryngology–Head and Neck Surgery 158(1S)', url: doi('10.1177/0194599817751030'), kind: 'Guideline for doctors' },
  { id: 'coach-fry', text: 'Nordström, 2025.', title: 'The ultimate guide to fry screams', where: 'deathdoom.com', url: 'https://deathdoom.com/blog/vocals/the-ultimate-guide-to-fry-screams/', kind: 'A singer’s advice, not a study' },
  { id: 'coach-anatomy', text: 'Smith, undated.', title: 'Screaming Anatomy 101', where: 'Jacob Burton Studios', url: 'https://jacobburtonstudios.com/blog/screaming-anatomy-101/', kind: 'A voice studio’s advice, not a study' },
  { id: 'coach-beginner', text: 'Ross M., 2025.', title: 'How to Scream Sing (without Hurting Your Throat!)', where: 'Music Strive', url: 'https://musicstrive.com/how-to-scream-sing', kind: 'Advice article, not a study' },
  { id: 'coach-squeeze', text: 'Weidenauer, 2021.', title: 'How to Fry Scream', where: 'Sing and Scream', url: 'https://singandscream.com/how-to-fry-scream/', kind: 'A vocal coach’s advice, not a study' },
] as const satisfies readonly Source[];

export type SourceId = (typeof SOURCES)[number]['id'];
export const sourceNumber = (id: SourceId): number => SOURCES.findIndex((s) => s.id === id) + 1;

export interface Claim {
  readonly text: string;
  readonly sources: readonly SourceId[];
}

export interface Step {
  readonly id: string;
  readonly part: string;
  readonly title: string;
  readonly text: readonly string[];
  /** Words the reader meets here for the first time. */
  readonly words?: readonly (readonly [string, string])[];
  readonly todo?: readonly string[];
  readonly right?: string;
  readonly wrong?: string;
  readonly control?: 'glottis' | 'fry' | 'squeeze' | 'scream' | 'mouth';
  readonly claims: readonly Claim[];
  /** Describes the picture for people who cannot see it. */
  readonly picture: string;
  readonly caption: 'breath' | 'mode' | 'none';
  readonly pose: Pose;
}

// The larynx sits at y = 5 and is drawn at 0.13 scale.
const L = (x: number, y: number, z: number): [number, number, number] => [x * 0.13, 5 + y * 0.13, 0.06 + z * 0.13];
const S = (w: number, h: number): [number, number] => [w * 0.13, h * 0.13];

const whole = { look: [0, 3.55, 0], size: [4.7, 8.7], turn: 28, tilt: 5, body: 1, cut: 0, upper: 1, mouth: 0.4 } as const;
const chest = { look: [0, 2.35, 0], size: [4.3, 4.7], turn: 24, tilt: 12, body: 1, cut: 0, upper: 1, mouth: 0.3 } as const;
const fromAbove = { look: L(0, 0.2, 0), size: S(3.9, 3.5), turn: 180, tilt: 58, body: 0, cut: 0, mouth: 0.4 } as const;
const sliced = { look: L(0, 0.05, 0), size: S(3.9, 4), turn: 14, tilt: 9, body: 0, cut: 1, mouth: 0.4 } as const;

export const STEPS: readonly Step[] = [
  {
    id: 'machine', part: 'Know your parts', title: 'Your voice is a machine with three parts',
    text: [
      'Every sound you make needs three things. Air from your lungs. Two small folds in your throat that turn the air into a buzz. And your throat and mouth, which shape the buzz into a sound people recognise.',
      'Talking, singing and screaming all use the same three parts. In a scream the buzz is rough instead of smooth. That is the whole idea, and the rest of this guide is about controlling it.',
    ],
    claims: [{ text: 'The voice box also guards your airway when you breathe and swallow. Making sound is only one of its jobs.', sources: ['cords'] }],
    picture: 'A see-through figure drawn in stacked lines. Air moves between the lungs and the mouth, through the voice box in the neck.',
    caption: 'breath',
    pose: { ...whole, mode: 'open', labels: [
      { at: 'mouth', text: '3. Mouth and throat: the shape', side: 'right', dy: -30 },
      { at: 'larynx', text: '2. Folds: the buzz', side: 'right', dy: 12 },
      { at: 'lungs', text: '1. Lungs: the air', side: 'left' },
    ] },
  },
  {
    id: 'diaphragm', part: 'Know your parts', title: 'What the diaphragm actually is',
    text: [
      'The diaphragm is a muscle. It is a thin sheet shaped like an upside-down bowl, and it stretches right across the middle of your body. It is the floor under your lungs and the ceiling over your belly.',
      'Its edge is fixed to the tip of your breastbone, your lower ribs and your spine. The pale centre is tough tissue that is not fixed to any bone, so it is free to move up and down.',
      'It does one job: it pulls air in. When the muscle tightens, the bowl flattens and moves down. Your lungs get more room and air flows in. When the muscle lets go, the bowl rises and air goes out.',
      'It also explains why your belly moves when you breathe. The bowl pushes down on your stomach and gut, and they have to go somewhere.',
      'Can you control it? Yes, through your breath. Most of the time it runs by itself, even while you sleep. But you can take over whenever you like: breathe in now, slowly, then stop halfway. You just told your diaphragm what to do.',
      'What you cannot do is feel it clearly or move it like a finger. So do not try to “find” the muscle. Control how fast, how deep and how long you breathe, and the diaphragm follows.',
    ],
    words: [['Diaphragm', 'say it “DIE-uh-fram”. The breathing muscle under your lungs.']],
    wrong: '“Push from your diaphragm” is common advice, but this muscle only pulls air in. To breathe out slowly, you let it relax little by little. When you need a push, your belly and rib muscles give it.',
    claims: [
      { text: 'It is a dome of muscle and tendon, and the main breathing muscle. Tightening it makes the chest bigger and draws air in.', sources: ['diaphragm'] },
      { text: 'The muscle grows from the breastbone tip, the lower six ribs and the spine. The centre has no bony attachment.', sources: ['diaphragm-rim'] },
      { text: 'You can drive it on purpose. When people took deliberate breaths, brain scans showed activity in the movement area, at the spot that makes the diaphragm tighten.', sources: ['control'] },
      { text: 'The same muscle also works automatically. Recordings picked it up both when people chose to breathe hard and when their body made them do it.', sources: ['both-ways'] },
      { text: 'Filmed inside an MRI scanner, singers’ diaphragms rose as they held a note, and briefly pulled down again when they jumped to a lower one. It works like a brake.', sources: ['jumps'] },
    ],
    picture: 'The diaphragm as an orange dome with a pale centre, across the lower chest. It flattens as the lungs fill and rises as they empty.',
    caption: 'breath',
    pose: { ...chest, mode: 'open', labels: [
      { at: 'lungs', text: 'Lung', side: 'left' },
      { at: 'tendon', text: 'Pale centre, free to move', side: 'left', dy: 58 },
      { at: 'diaphragm', text: 'Diaphragm', side: 'right' },
      { at: 'belly', text: 'Belly moves out', side: 'right', dy: 10 },
    ] },
  },
  {
    id: 'folds', part: 'Know your parts', title: 'Meet your vocal folds',
    text: [
      'Many people call them vocal cords, but they are not strings. They are two small folds of muscle with a soft, damp cover. They lie flat across the top of your windpipe, inside the voice box.',
      'Put a finger on the front of your neck and hum. The part that buzzes is your voice box.',
      'You are looking down your own throat. The folds meet at the front and open at the back, like a V. Open lets you breathe. Closed lets you make sound: air pushes them apart, they spring back together, and this repeats many times every second. That is the buzz.',
    ],
    words: [
      ['Larynx', 'say it “LA-rinks”. The voice box.'],
      ['Vocal folds', 'the two folds that buzz.'],
      ['Glottis', 'the gap between them. When you change the gap, you change the sound.'],
    ],
    claims: [{ text: 'Doctors divide the voice box into three floors: above the folds, the folds themselves, and below them.', sources: ['cords'] }],
    picture: 'Looking down into the voice box. Two pale folds form a V, open at the back, with air passing through the gap.',
    caption: 'breath',
    pose: { ...fromAbove, upper: 0, mode: 'open', labels: [
      { at: 'folds', text: 'Vocal fold', side: 'left' },
      { at: 'gap', text: 'The gap (glottis)', side: 'right', dy: 190 },
      { at: 'epiglottis', text: 'Lid that covers it when you swallow', side: 'right', dy: -6 },
    ] },
  },
  {
    id: 'false-folds', part: 'Know your parts', title: 'The second pair, just above',
    text: [
      'Above your vocal folds sits another pair: the false vocal folds. You do not need them for ordinary talking. They matter here because rough singing often brings in the parts above the real folds.',
      'We sliced the voice box in half so you can see both pairs. The pale pair below makes your normal voice. The violet pair above can squeeze in and shake.',
      'Remember which pair is which. When people argue about types of scream, this is what they are arguing about.',
    ],
    words: [['False folds', 'the upper pair. Also called ventricular folds.']],
    claims: [
      { text: 'Throat films of 20 singers matched different rough sounds to different parts. In one the false folds shook. In others it was the small cartilages behind them.', sources: ['effects'] },
    ],
    picture: 'The voice box sliced open, seen from the front. Two pale folds below, two violet false folds above, with a small space between each pair.',
    caption: 'mode',
    pose: { ...sliced, upper: 1, mode: 'hum', labels: [
      { at: 'falseFolds', text: 'False folds', side: 'left', dy: -20 },
      { at: 'folds', text: 'Vocal folds', side: 'right', dy: 10 },
      { at: 'below', text: 'Air from the lungs', side: 'left', dy: 10 },
    ] },
  },
  {
    id: 'breathe-low', part: 'Learn to breathe', title: 'Take a low breath',
    text: [
      'Most beginners lift their shoulders when they take a big breath. That adds tension right next to your throat. A low breath leaves the throat alone.',
      'This is what people mean by diaphragmatic breathing. You always use your diaphragm to breathe. The skill is letting it move down fully while your neck and shoulders do nothing.',
    ],
    todo: [
      'Lie on your back. Put one hand on your belly and one on your chest.',
      'Breathe in through your nose while the figure counts to 4. Let the belly hand rise. Your lower ribs widen too, and that is good.',
      'Breathe out on a soft “sss” while it counts to 8. Do not squeeze the last air out.',
      'Do five breaths. Then try the same thing standing up.',
    ],
    right: 'Your belly and lower ribs move, and your shoulders stay still.',
    wrong: 'If you feel dizzy, you are breathing too much. Stop, breathe normally, and take smaller breaths next time.',
    claims: [
      { text: 'Singers in an MRI scanner used the diaphragm and the ribcage together, both lying down and upright. So do not try to breathe with your belly only.', sources: ['gravity'] },
    ],
    picture: 'The lower body filling and emptying. The orange diaphragm moves down for a count of 4 and rises for a count of 8 while the belly moves out and in.',
    caption: 'breath',
    pose: { ...chest, look: [0, 2.6, 0], size: [4.3, 5.4], turn: 62, tilt: 7, mode: 'open', labels: [
      { at: 'diaphragm', text: 'Goes down as you breathe in', side: 'left', dy: -26 },
      { at: 'belly', text: 'Belly hand rises', side: 'right' },
    ] },
  },
  {
    id: 'breathe-out', part: 'Learn to breathe', title: 'Let it out slowly',
    text: [
      'Breathing out is the part that matters most. A scream needs a steady stream of air. If all your air falls out in the first second, your throat will squeeze to make up for it.',
      'Your chest wants to collapse as soon as you start. Your job is to slow that down.',
    ],
    todo: [
      'Take a low breath, comfortable, not huge.',
      'Hiss “sss”, as even as a tyre with a tiny leak. Keep your ribs wide for as long as you can.',
      'Stop while you still have some air left. Rest, and do it five times.',
      'Then hiss in short bursts: “ss, ss, ss”. Feel your belly give a small push for each one.',
    ],
    right: 'The hiss is the same loudness from start to finish.',
    wrong: 'If the hiss starts loud and fades fast, take less air and start quieter.',
    claims: [
      { text: 'A review of singing research found that controlling the breath out matters more than how much air you take in. Trained singers do not have bigger lungs than other people.', sources: ['breath-review'] },
    ],
    picture: 'The whole figure breathing out. The diaphragm rises slowly and evenly while air streams out of the mouth.',
    caption: 'breath',
    pose: { ...whole, look: [0, 3.9, 0.2], size: [4.8, 7.8], turn: 48, mode: 'airy', labels: [
      { at: 'mouth', text: 'Thin, even stream', side: 'right', dy: -26 },
      { at: 'diaphragm', text: 'Rises slowly', side: 'left', dy: 20 },
    ] },
  },
  {
    id: 'glottis', part: 'Control the gap', title: 'Open, airy, buzzing, shut',
    text: [
      'You already control the gap between your folds. You do it every time you talk. Now you will do it on purpose, because a scream depends on finding the right setting.',
      'Press each one to hear it and see it, then copy it. “Open” is nearly silent, so listen closely.',
    ],
    control: 'glottis',
    todo: [
      'Open: breathe out silently. Nothing touches.',
      'Airy: sigh a soft “haaa”. The folds come close, but air leaks.',
      'Buzzing: hum “mmm”. The folds meet and vibrate.',
      'Shut: say “uh-oh” and stop in the middle. That tiny catch is your folds closed tight. Hold it gently for one second, then let go.',
      'Slide between them: “haaa” into “mmm” and back. Go slowly, and stay quiet.',
    ],
    right: 'You can move from airy to buzzing and back without a jolt.',
    wrong: 'If “shut” feels like lifting something heavy, you are using far too much force. It should be as light as saying “uh-oh”.',
    claims: [
      { text: 'Closing the folds is not all or nothing. Metal singers’ growls had folds pressed together less, with more air passing. Their high, reinforced notes had folds pressed together more.', sources: ['growl-air'] },
    ],
    picture: 'Looking down at the vocal folds as they change between wide open, nearly closed, vibrating, and fully shut.',
    caption: 'mode',
    pose: { ...fromAbove, upper: 0, mode: 'airy', labels: [{ at: 'gap', text: 'The gap', side: 'right', dy: 190 }] },
  },
  {
    id: 'fry', part: 'Make the sound', title: 'Find your vocal fry',
    text: [
      'Vocal fry is the low, creaky sound of a sleepy voice in the morning. It sounds like a slow zip or popping corn. It is quiet, and it needs almost no air.',
      'In a hum the puffs of air come so fast that you hear one smooth note. In fry they come so slowly that you can almost count them. Press play and compare the two lines.',
    ],
    control: 'fry',
    todo: [
      'Say a low, lazy “uhhh”, as if someone woke you up.',
      'Let the note slide down until it breaks into creaks.',
      'Use less air than you think. If it turns into a note, you are giving it too much.',
      'Hold the creak for 5 seconds. Rest. Repeat five times.',
      'Now start straight on the creak, with no note before it.',
    ],
    right: 'You hear separate pops, your throat feels loose, and it takes no effort.',
    wrong: 'If nothing comes out, you are squeezing too hard. Yawn, sigh, and start again from the lazy “uhhh”.',
    claims: [
      { text: 'In 20 speakers, normal voice used almost three times as much air as fry. Fry was also lower and much less regular.', sources: ['fry'] },
      { text: 'Coaches start in the same place: a relaxed creak on a gentle “uh” or a low “ah”, with a tiny amount of air.', sources: ['coach-fry', 'coach-beginner'] },
    ],
    picture: 'The sliced voice box in fry. The pale folds stay closed most of the time and pop open briefly, letting out one small puff each time.',
    caption: 'mode',
    pose: { ...sliced, upper: 1, mode: 'fry', labels: [
      { at: 'folds', text: 'Closed, then one quick pop', side: 'right', dy: 10 },
      { at: 'below', text: 'Very little air', side: 'left', dy: 10 },
    ] },
  },
  {
    id: 'squeeze', part: 'Make the sound', title: 'Add a gentle squeeze',
    text: [
      'Singers call this compression. It means holding your vocal folds together a little more firmly, so less air slips through. It is the light catch from “uh-oh”, but not fully shut.',
      'You already use some of it. Fry only works because the folds stay closed most of the time. Now you will learn to turn that hold up and down on purpose.',
      'Why bother? Too loose, and the creak turns into a breathy hiss that runs out of air. Held well, a small stream of air makes a solid, crackly sound, so you have breath left for the words.',
      'The hold should be small and deep in the voice box. It is not your neck, your jaw, or your whole throat gripping.',
    ],
    words: [['Compression', 'pressing the folds together. Also called glottal compression, because the glottis is the gap you are closing.']],
    control: 'squeeze',
    todo: [
      'Say “uh-oh” quietly and notice the light catch in the middle.',
      'Start your quiet fry. Let it go breathy on purpose, so you hear air leaking.',
      'Now bring back a hint of that catch, until the hiss goes and the pops sound clear.',
      'Go back and forth five times: breathy, clear, breathy, clear. Stay quiet.',
      'Hold the clear one and slowly say “yeah”. Keep the hold the same while your mouth moves.',
    ],
    right: 'The pops get clearer, not louder, and your neck stays soft.',
    wrong: 'If the sound chokes off, your neck tightens or your face goes red, let go and start again with half as much. More squeeze is not better. Some lessons teach this by bearing down, as if lifting something heavy. Skip that without a teacher beside you.',
    claims: [
      { text: 'Throat films of one metal singer link vocal fry to folds that are held together strongly and stay closed for a long part of each cycle.', sources: ['scream-film'] },
      { text: 'One coach builds the fry scream from rasp, compression and creak. Their meaning of the word is wider than ours: the false folds and the space above them close in too.', sources: ['coach-squeeze'] },
      { text: 'That coach says some compression keeps the voice steadier when the vowel changes. That may be why people say it helps with words. We found no study that tests it.', sources: ['coach-squeeze'] },
    ],
    picture: 'The sliced voice box as the squeeze changes. Too loose, the folds never quite meet and air leaks. Held gently, they pop open briefly. Too tight, the lower pair clamps shut, the upper pair closes in, and no air passes.',
    caption: 'mode',
    pose: { ...sliced, upper: 1, mode: 'fry', labels: [
      { at: 'folds', text: 'Hold gently here', side: 'right', dy: 10 },
      { at: 'falseFolds', text: 'Do not clamp here', side: 'left', dy: -20 },
    ] },
  },
  {
    id: 'scream', part: 'Make the sound', title: 'Turn the fry into a scream',
    text: [
      'Now put the three pieces together. Steady breath: a slow, even stream, which singers call support. Compression: the gentle hold that stops air leaking. Fry: the creak itself.',
      'You keep the loose, crackly feeling and add air a little at a time, until the separate pops blur into one steady rasp.',
      'Your first one will be small and quiet, and a bit silly. That is correct. On records a microphone makes it huge. Aim for the texture. Leave volume for much later.',
    ],
    control: 'scream',
    todo: [
      'Take a low breath. Start your fry on “eh”, as in “bed”, quietly, with the gentle hold from the last step.',
      'Keep the creak and open your mouth a little more, like the start of a yawn.',
      'Let slightly more air through, as if you were whispering to someone across a room.',
      'When the pops turn into a rasp, hold it for 2 seconds. Stop. Take two normal breaths.',
      'Do five of these, then rest for a few minutes.',
    ],
    right: 'It sounds rough but feels easy. You can talk normally straight afterwards.',
    wrong: 'If it scratches, tickles or makes you cough, stop at once. Go back to quiet fry, and use less air. Never push through it.',
    claims: [
      { text: 'High-speed films of six singers found two families of rough sound. In one, the real folds keep a steady beat and the parts above add roughness. In the other, the real folds themselves shake in a chaotic way and make the noise.', sources: ['highspeed'] },
      { text: 'In films of one singer’s fry scream, the throat narrowed strongly and the voice box rose. That hid the real folds from the camera, so nobody could see how firmly they closed.', sources: ['scream-film'] },
      { text: 'Rough voices driven by the false folds used two to four times the air of normal voice in one trained singer. Growls also used more air and more pressure.', sources: ['false-air', 'growl-air'] },
      { text: 'Coaches disagree about risk. One article calls fry the safest scream. A voice studio says the opposite, because it works the real folds directly, and tells beginners to get a teacher.', sources: ['coach-beginner', 'coach-anatomy'] },
    ],
    picture: 'The sliced voice box in a scream. The pale folds shake unevenly, the violet false folds move in above them, and a fast, rough stream of air passes through.',
    caption: 'mode',
    pose: { ...sliced, upper: 1, mode: 'scream', labels: [
      { at: 'falseFolds', text: 'Move in, may shake', side: 'left', dy: -20 },
      { at: 'folds', text: 'Shake unevenly', side: 'right', dy: 10 },
      { at: 'below', text: 'More air than fry', side: 'left', dy: 10 },
    ] },
  },
  {
    id: 'shape', part: 'Make the sound', title: 'Shape it with your mouth',
    text: [
      'The folds make the rasp. Your mouth decides whether it sounds dark, bright, small or big. You can change the sound a lot without touching your throat, so always try this before you try more force.',
      'Clear words are made here too. The hold at your folds keeps the rasp steady. Your lips, tongue and jaw still have to form every letter.',
      'Pick a vowel. Watch the mouth and tongue, and listen to the same rasp change.',
    ],
    control: 'mouth',
    todo: [
      'Make your small rasp on “oo”, then “eh”, then “ah”.',
      'Keep the air the same. Move only your lips, jaw and tongue.',
      'Choose the one that feels easiest and practise on that vowel first.',
      'Add a word: “yeah” is a good one. Then a short line from a song. Whisper the line first, with big, lazy mouth shapes, then keep those shapes in the rasp.',
    ],
    right: 'The sound seems to sit in your mouth, not down in your throat.',
    wrong: 'If your jaw or tongue gets stiff, shake it loose, then start with a smaller sound.',
    claims: [
      { text: 'Scans of one professional singer showed a different throat and tongue shape for each kind of rough sound. For a growl, the voice box dropped and the tongue pulled back.', sources: ['shape'] },
      { text: 'Screamed words are hard to follow, but not hopeless. Asked to pick a growled word out of four, death metal fans got 66% right and other listeners 51%. Guessing would give 25%.', sources: ['lyrics'] },
      { text: 'The vowels and the “in the mouth, not the throat” feeling are a singer’s advice. No study has tested them.', sources: ['coach-fry'] },
    ],
    picture: 'The head from the side, drawn in lines. The mouth opens and the tongue drops as the vowel changes from oo to ah.',
    caption: 'none',
    pose: { look: [0, 5.85, 0.2], size: [2.9, 3.3], turn: 84, tilt: 2, body: 0.8, cut: 0, upper: 1, mode: 'scream', mouth: 0.55, labels: [
      { at: 'mouth', text: 'Mouth', side: 'right', dy: -34 },
      { at: 'tongue', text: 'Tongue', side: 'right', dy: 62 },
      { at: 'throat', text: 'Throat', side: 'left' },
      { at: 'larynx', text: 'Voice box', side: 'left', dy: 12 },
    ] },
  },
  {
    id: 'practise', part: 'Keep your voice', title: 'Practise without wrecking your voice',
    text: [
      'Short and often beats long and rare. Here is a session you can do most days. The times are our suggestion. No study has worked out the right amount for beginners.',
    ],
    todo: [
      '2 minutes: low breaths and slow hisses.',
      '2 minutes: hum up and down, easy and quiet.',
      '2 minutes: quiet fry.',
      '3 minutes: small screams, 2 seconds each, with rests between. Check that the squeeze stays gentle.',
      '1 minute: hum again. It should feel the same as before. If it does not, skip tomorrow.',
    ],
    right: 'Your speaking voice sounds the same after practice as before.',
    wrong: 'Pain, a tickle, a hoarse voice or lost high notes all mean stop for the day. Do not scream with a cold. If you are hoarse for 4 weeks, see a doctor. Go straight away if you have trouble breathing, cough up blood, or find a lump in your neck.',
    claims: [
      { text: 'Twenty professionals who use and teach rough sounds still had healthy voices 14 years later. They were trained experts, and some of the researchers teach the method, so this does not show that beginners are safe.', sources: ['years'] },
      { text: 'Most of 21 rock singers had healthy folds, but the authors could not rule out harm from using these sounds more, or for longer.', sources: ['rock'] },
      { text: 'In scans of one person, raw angry screaming squeezed the throat much like swallowing does. A trained loud voice avoided that. This is why you practise calm.', sources: ['angry'] },
      { text: 'Going without fluids makes the voice measurably worse, and drinking water improves it.', sources: ['water'] },
      { text: 'Doctors are told to look at the voice box when hoarseness has not improved within 4 weeks, or sooner if something serious is suspected.', sources: ['hoarse'] },
    ],
    picture: 'The whole figure at rest, breathing slowly.',
    caption: 'breath',
    pose: { ...whole, turn: -24, mode: 'open', labels: [] },
  },
];

export const PARTS: readonly { readonly name: string; readonly steps: readonly Step[] }[] =
  [...new Set(STEPS.map((s) => s.part))].map((name) => ({ name, steps: STEPS.filter((s) => s.part === name) }));
