export const parts = [
  ['שם עצם', 'Noun', 'אדם, מקום, חפץ או רעיון', 'The dog runs.', 'dog', 'cat'],
  [
    'כינוי גוף',
    'Pronoun',
    'מילה שמחליפה שם עצם',
    'She runs fast.',
    'She',
    'They',
  ],
  ['פועל', 'Verb', 'פעולה או מצב', 'They play tennis.', 'play', 'run'],
  [
    'שם תואר',
    'Adjective',
    'מתאר שם עצם',
    'A small dog sleeps.',
    'small',
    'happy',
  ],
  [
    'תואר הפועל',
    'Adverb',
    'מתאר איך, מתי או באיזו תדירות מתרחשת פעולה',
    'She sings beautifully.',
    'beautifully',
    'quickly',
  ],
  [
    'מילת יחס',
    'Preposition',
    'מתארת קשר כמו מקום או זמן',
    'The cat is under the table.',
    'under',
    'in',
  ],
  [
    'מילת חיבור',
    'Conjunction',
    'מחברת בין מילים או חלקי משפט',
    'Tom and Maya sing.',
    'and',
    'but',
  ],
  [
    'תווית או קובע',
    'Determiner',
    'מציין לאיזה שם עצם מתכוונים או מה הכמות',
    'The sun shines.',
    'The',
    'a',
  ],
];
export const verbs = `play played played plays playing לשחק
work worked worked works working לעבוד
study studied studied studies studying ללמוד
go went gone goes going ללכת
watch watched watched watches watching לצפות
buy bought bought buys buying לקנות
read read read reads reading לקרוא
write wrote written writes writing לכתוב
run ran run runs running לרוץ
eat ate eaten eats eating לאכול
drink drank drunk drinks drinking לשתות
take took taken takes taking לקחת
give gave given gives giving לתת
make made made makes making להכין
do did done does doing לעשות
have had had has having להחזיק
be was/were been is being להיות
see saw seen sees seeing לראות
come came come comes coming לבוא
learn learned/learnt learned/learnt learns learning ללמוד
sleep slept slept sleeps sleeping לישון
get got got/gotten gets getting לקבל
say said said says saying לומר
speak spoke spoken speaks speaking לדבר
think thought thought thinks thinking לחשוב
teach taught taught teaches teaching ללמד
catch caught caught catches catching לתפוס
bring brought brought brings bringing להביא
sing sang sung sings singing לשיר
swim swam swum swims swimming לשחות
fly flew flown flies flying לעוף
drive drove driven drives driving לנהוג
ride rode ridden rides riding לרכוב
meet met met meets meeting לפגוש
know knew known knows knowing לדעת
find found found finds finding למצוא
feel felt felt feels feeling להרגיש
fall fell fallen falls falling ליפול
hold held held holds holding להחזיק
hear heard heard hears hearing לשמוע
leave left left leaves leaving לעזוב
lose lost lost loses losing לאבד
pay paid paid pays paying לשלם
sit sat sat sits sitting לשבת
stand stood stood stands standing לעמוד
wear wore worn wears wearing ללבוש
begin began begun begins beginning להתחיל
build built built builds building לבנות
break broke broken breaks breaking לשבור
choose chose chosen chooses choosing לבחור
cut cut cut cuts cutting לחתוך
draw drew drawn draws drawing לצייר
forget forgot forgotten forgets forgetting לשכוח
grow grew grown grows growing לגדול
keep kept kept keeps keeping לשמור
put put put puts putting לשים
sell sold sold sells selling למכור
send sent sent sends sending לשלוח
show showed shown/showed shows showing להראות
tell told told tells telling לספר
throw threw thrown throws throwing לזרוק
understand understood understood understands understanding להבין
win won won wins winning לנצח
walk walked walked walks walking לצעוד
talk talked talked talks talking לשוחח
listen listened listened listens listening להקשיב
open opened opened opens opening לפתוח
close closed closed closes closing לסגור
jump jumped jumped jumps jumping לקפוץ
dance danced danced dances dancing לרקוד
help helped helped helps helping לעזור
call called called calls calling להתקשר
clean cleaned cleaned cleans cleaning לנקות
cook cooked cooked cooks cooking לבשל
wash washed washed washes washing לשטוף
start started started starts starting להתחיל
finish finished finished finishes finishing לסיים
want wanted wanted wants wanting לרצות
need needed needed needs needing להצטרך
like liked liked likes liking לחבב
love loved loved loves loving לאהוב
move moved moved moves moving לזוז
live lived lived lives living לגור
visit visited visited visits visiting לבקר
wait waited waited waits waiting לחכות
ask asked asked asks asking לשאול
answer answered answered answers answering לענות
change changed changed changes changing לשנות
enjoy enjoyed enjoyed enjoys enjoying ליהנות
try tried tried tries trying לנסות
cry cried cried cries crying לבכות
carry carried carried carries carrying לשאת
look looked looked looks looking להסתכל
stop stopped stopped stops stopping לעצור
smile smiled smiled smiles smiling לחייך
plan planned planned plans planning לתכנן
paint painted painted paints painting לצבוע
remember remembered remembered remembers remembering לזכור
use used used uses using להשתמש
pass passed passed passes passing לעבור`
  .split('\n')
  .map((s) => s.split(' '));

export const tails = [
  'tennis',
  'at home',
  'English',
  'to school',
  'TV',
  'fruit',
  'books',
  'stories',
  'in the park',
  'rice',
  'tea',
];
export const tenses = [
  'Present Simple',
  'Present Continuous',
  'Past Simple',
  'Future Simple',
  'Present Perfect',
  'Past Continuous',
  'Past Perfect',
  'Future Continuous',
  'Present Perfect Continuous',
  'Past Perfect Continuous',
  'Future Perfect',
  'Future Perfect Continuous',
];
