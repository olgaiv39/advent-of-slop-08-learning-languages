import { tr, type Local } from './copy.ts';
import { type Collection, type Level } from './lexicon.ts';
import type { Evidence } from './sources.ts';

export const lessonCopy = {
  before: tr(['Before the Cinema','A five-minute primer. Find the planet, its people, the thing everyone wants, and a first word to listen for.'],['Przed seansem','Pięciominutowe wprowadzenie. Poznaj planetę, jej mieszkańców, przedmiot powszechnego pożądania i pierwsze słowo do wychwycenia ze słuchu.'],['Перед сеансом','Пятиминутное введение. Познакомьтесь с планетой, её жителями, предметом всеобщего интереса и первым словом, которое стоит услышать.']),
  desert: tr(['The Desert','Water, shelter and the words people use to survive.'],['Pustynia','Woda, schronienie i słowa potrzebne do przetrwania.'],['Пустыня','Вода, укрытие и слова, которые нужны для выживания.']),
  faith: tr(['Faith and Prophecy','Compare titles, rituals and promises of a different future.'],['Wiara i proroctwo','Porównaj tytuły, rytuały i obietnice innej przyszłości.'],['Вера и пророчество','Сравните титулы, обряды и обещания иного будущего.']),
  power: tr(['The Language of Power','Follow the words institutions use to claim authority.'],['Język władzy','Prześledź, jak instytucje uzasadniają swoją władzę słowami.'],['Язык власти','Проследите, какими словами институты утверждают свою власть.']),
  translation: tr(['Lost in Translation','Read literal images alongside what the speaker means.'],['Utracone w tłumaczeniu','Zestaw dosłowne obrazy z tym, co chce powiedzieć rozmówca.'],['Трудности перевода','Сопоставьте буквальные образы с тем, что имеет в виду говорящий.']),
  beyond: tr(['Beyond Arrakis','Meet Imperial Galach, other registers, and documented real-world parallels.'],['Poza Arrakis','Poznaj imperialny galach, inne rejestry i udokumentowane podobieństwa do rzeczywistych języków.'],['За пределами Арракиса','Познакомьтесь с имперским галахом, другими регистрами и подтверждёнными параллелями с реальными языками.']),
} satisfies Record<Collection,Local<string[]>>;

export const primer = ['arrakis','fremen','sietch','stillsuit','shai-hulud','melange','sa-fadla','ekkeri','lek'] as const;

type EntryQuestion = {
  id: string;
  entry: string;
  kind: 'recognition' | 'meaning' | 'related';
  correct: string;
  choices: readonly [string,string,string,string];
};
type WrittenQuestion = {
  id: string;
  entry: string;
  kind: 'literal' | 'cultural' | 'structure';
  correct: string;
  choices: readonly [string,string,string,string];
  prompt: Local<string>;
  labels: Local<readonly [string,string,string,string]>;
  explanation: Local<string>;
  spoiler: Level;
  evidence: Evidence[];
};
export type Question = EntryQuestion | WrittenQuestion;
const item = (id:string, kind:EntryQuestion['kind'], entry:string, correct:string, distractors:[string,string,string]): EntryQuestion =>
  ({id,kind,entry,correct,choices:[correct,...distractors]});
const relates = (id:string, entry:string, correct:string, distractors:[string,string,string]) => item(id,'related',entry,correct,distractors);
const word = (entry:string, distractors:[string,string,string]) => item(`recognise-${entry}`,'recognition',entry,entry,distractors);
const meaning = (entry:string, distractors:[string,string,string]) => item(`meaning-${entry}`,'meaning',entry,entry,distractors);
const options = (en:WrittenQuestion['labels']['en'],pl:WrittenQuestion['labels']['pl'],ru:WrittenQuestion['labels']['ru']) => tr(en,pl,ru);
function written(id:string,entry:string,kind:WrittenQuestion['kind'],prompt:Local<string>,labels:WrittenQuestion['labels'],
  explanation:Local<string>,spoiler:Level=0,evidence:Evidence[]=[]):WrittenQuestion{
  return {id,entry,kind,prompt,labels,explanation,spoiler,evidence,choices:['a','b','c','d'],correct:'a'};
}

export const questions: readonly Question[] = [
  word('arrakis',['salusa','sietch','galach']),
  meaning('fremen',['bene-gesserit','sardaukar','fedaykin']),
  word('sietch',['erg','sink','suk']),
  meaning('stillsuit',['sandsnork','catchpocket','stilltent']),
  meaning('shai-hulud',['sietch','fremen','arrakis']),
  word('melange',['solari','erg','literjon']),
  meaning('sa-fadla',['fadilii-rush','chivrassha','ru-cheshah']),
  word('ekkeri',['lek','dumin','shadvi']),
  word('lek',['ekkeri','ukri','dumin']),
  meaning('charra',['ats','shi','fadilii-rush']),
  word('saya-lehiiz',['sa-fadla','fadilii-rush','shaidih-chana']),
  word('shaidih-chana',['qumih-ifradh','saya-lehiiz','ru-cheshah']),
  meaning('kwadif',['kwadi','ukrin','dumin']),
  meaning('ukrin',['ukri','kwadi','shadvi']),
  word('shadvi',['shadaut','dumin','ekkeri']),
  word('naib',['sayyadina','truthsayer','padishah']),
  meaning('sayyadina',['naib','mahdi','reverend-mother']),
  word('kanly',['great-convention','landsraad','choam']),
  word('mentat',['sardaukar','truthsayer','naib']),
  meaning('galach',['chakobsa-book','zensunni','kitab']),
  meaning('guild',['choam','landsraad','great-convention']),
  word('panoplia',['missionaria','kitab','great-convention']),
  relates('pair-water-pouch','catchpocket','stillsuit',['solari','kwadi','erg']),
  relates('pair-worm-tool','maker-hooks','maker',['solari','galach','shadvi']),
  relates('pair-water-honour','shadout','shadaut',['habib','lek','ukrin']),
  relates('pair-shelter-air','sandsnork','stilltent',['guild','mahdi','suk']),
  written('literal-sand','drink-sand','literal',
    tr('What image does Zaihaash lek use literally?','Jaki obraz dosłownie przywołuje Zaihaash lek?','Какой образ буквально содержит Zaihaash lek?'),
    options(['Drinking sand','Swallowing wind','Wasting water','Inhaling dust'],['Picie piasku','Połykanie wiatru','Marnowanie wody','Wdychanie pyłu'],['Питьё песка','Глотание ветра','Трата воды','Вдыхание пыли']),
    tr('The literal image is drinking sand. The idiom challenges someone’s judgment.','Dosłowny obraz to picie piasku. Idiom podważa czyjś osąd.','Буквальный образ — питьё песка. Идиома ставит под сомнение чью-то рассудительность.'),1),
  written('context-sand','drink-sand','cultural',
    tr('What is Chani doing with the sand idiom in Villeneuve’s example?','Co Chani robi za pomocą idiomu o piasku w przykładzie Villeneuve’a?','Что делает Чани, употребляя идиому о песке в примере Вильнёва?'),
    options(['Challenging a judgment','Describing a ritual','Questioning a route','Warning of a storm'],['Podważa czyjś osąd','Opisuje rytuał','Kwestionuje trasę','Ostrzega przed burzą'],['Оспаривает суждение','Описывает обряд','Ставит под сомнение маршрут','Предупреждает о буре']),
    tr('Villeneuve describes a sharp rebuke. An English subtitle can preserve the intention while replacing the image.','Villeneuve mówi o ostrej reprymendzie. Napis może zachować intencję i zastąpić obraz.','Вильнёв объясняет это как резкий упрёк. Субтитр может сохранить намерение говорящего, заменив образ.'),1),
  written('literal-habbin','habbin','literal',
    tr('What image is built into the name habbin?','Jaki obraz kryje się w nazwie habbin?','Какой образ заложен в названии habbin?'),
    options(['A small drum','A small bell','A hollow flute','A hollow reed'],['Mały bęben','Mały dzwon','Pusty flet','Pusta trzcina'],['Маленький барабан','Маленький колокол','Полая флейта','Полая тростинка']),
    tr('Peterson derives the word from habib, drum. The English word thumper foregrounds the sound.','Peterson wywodzi słowo od habib, „bęben”. Angielski thumper podkreśla odgłos uderzeń.','Питерсон выводит слово из habib, «барабан». Английское thumper подчёркивает звук ударов.')),
  written('context-lisan','lisan-al-gaib','literal',
    tr('Which pair distinguishes Herbert’s gloss from the documented Arabic comparison?','Która para odróżnia hasło Herberta od udokumentowanego porównania z arabskim?','Какая пара отделяет глоссу Герберта от документированной арабской параллели?'),
    options(['Voice from another world / tongue of the unseen','Voice of the desert / speech of the silent','Speaker for a people / guide from afar','Herald of the future / tongue of prophecy'],
      ['Głos z innego świata / język tego, co niewidzialne','Głos pustyni / mowa milczących','Rzecznik ludu / przewodnik z daleka','Zwiastun przyszłości / język proroctwa'],
      ['Голос из иного мира / язык Незримого','Голос пустыни / речь молчащих','Глашатай народа / проводник издалека','Вестник будущего / язык пророчества']),
    tr('The title in the novel points to an outsider. The Arabic comparison is closer to the unseen.','Tytuł w powieści wskazuje na kogoś przybywającego z zewnątrz. Arabskie porównanie odwołuje się do niewidzialnego.','Титул в романе указывает на пришельца. Арабская параллель связана с Незримым.')),
  written('context-mahdi','mahdi','cultural',
    tr('How does the novel’s Mahdi title differ from the Arabic word’s literal sense?','Czym różni się powieściowy tytuł Mahdi od dosłownego znaczenia arabskiego słowa?','Чем титул Махди в романе отличается от буквального значения арабского слова?'),
    options(['The novel stresses where the saviour leads others.','The novel stresses who guided the saviour.','The novel stresses the saviour’s family line.','The novel stresses the date of the saviour’s birth.'],
      ['Powieść podkreśla, dokąd zbawca poprowadzi innych.','Powieść podkreśla, kto poprowadził zbawcę.','Powieść podkreśla pochodzenie rodu zbawcy.','Powieść podkreśla datę narodzin zbawcy.'],
      ['Роман подчёркивает, куда спаситель ведёт других.','Роман подчёркивает, кто наставил спасителя.','Роман подчёркивает родословную спасителя.','Роман подчёркивает дату рождения спасителя.']),
    tr('In Arabic the lexical sense is someone rightly guided. In Herbert’s glossary the expected leader will guide the Fremen to paradise.','W arabskim jest to ktoś właściwie poprowadzony. U Herberta oczekiwany przywódca sam poprowadzi Fremenów do raju.','По-арабски это тот, кто наставлен на верный путь. У Герберта ожидаемый предводитель сам ведёт фрименов в рай.')),
  written('context-missionaria','missionaria','cultural',
    tr('Which action fits the Missionaria Protectiva in Herbert’s setting?','Które działanie odpowiada roli Missionaria Protectiva u Herberta?','Какое действие соответствует роли Миссионарии Протектива у Герберта?'),
    options(['Spreading stories future sisters can invoke','Training navigators to guide vessels','Ratifying feuds between the Great Houses','Enforcing water rations across sietches'],
      ['Rozsiewanie opowieści, do których odwołają się przyszłe siostry','Szkolenie nawigatorów do prowadzenia statków','Zatwierdzanie waśni między Wielkimi Rodami','Egzekwowanie racji wody między siczami'],
      ['Распространять истории, к которым смогут обратиться будущие сёстры','Обучать навигаторов управлению судами','Утверждать распри между Великими Домами','Следить за нормированием воды между сиетчами']),
    tr('The branch spreads beliefs in advance. Their later use can give an adept protection and influence.','Komórka rozpowszechnia wierzenia z wyprzedzeniem. Ich późniejsze wykorzystanie daje adeptce ochronę i wpływy.','Подразделение распространяет верования заранее. Позднее они могут дать сестре защиту и влияние.')),
  written('context-sietch','sietch','cultural',
    tr('What change in use does Herbert describe for sietch?','Jaką zmianę użycia słowa sietch opisuje Herbert?','Какое изменение употребления sietch описывает Герберт?'),
    options(['Emergency gathering place to inhabited cave settlement','Water market to regional refuge','Seasonal camp to spice collection depot','Sacred gathering to formal court'],
      ['Od miejsca zbiórki w razie zagrożenia do zamieszkanej osady jaskiniowej','Od targu wodnego do regionalnego schronienia','Od sezonowego obozu do składu przyprawy','Od zgromadzenia religijnego do sądu'],
      ['От места экстренного сбора до обитаемого пещерного поселения','От рынка воды до регионального убежища','От сезонного лагеря до склада пряности','От религиозного собрания до официального суда']),
    tr('An older emergency sense broadens to cover a permanent community’s cave complex.','Starsze znaczenie związane z zagrożeniem obejmuje później jaskinie zamieszkane przez stałą wspólnotę.','Раннее значение, связанное с опасностью, расширяется до пещер постоянной общины.')),
  written('context-shai','shai-hulud','cultural',
    tr('What can a sacred use of Shai-Hulud add to a reference to a worm?','Co sakralne użycie nazwy Shai-Hulud może dodać do wzmianki o czerwiu?','Что сакральное употребление имени Шаи-Хулуд добавляет к упоминанию червя?'),
    options(['An invocation of an earth deity','A count of the animal’s age','A warning about a young specimen','A name for the worm’s rider'],['Przywołanie bóstwa ziemi','Wskazanie wieku zwierzęcia','Ostrzeżenie przed młodym osobnikiem','Imię jeźdźca czerwia'],['Обращение к божеству земли','Указание на возраст животного','Предупреждение о молодом черве','Имя всадника червя']),
    tr('Herbert records both a zoological reference and a religious register. Tone and situation can distinguish them.','Herbert odnotowuje znaczenie zoologiczne i rejestr religijny. Rozróżnienie zależy od tonu i sytuacji.','Герберт отмечает обозначение животного и религиозный регистр. Их помогают различить тон и ситуация.')),
  written('context-chakobsa','chakobsa-book','cultural',
    tr('What is shared across the novel and film uses of Chakobsa?','Co łączy powieściowe i filmowe użycie nazwy Chakobsa?','Что общего у слова Chakobsa в романе и в фильмах?'),
    options(['An inherited language name','An identical spoken lexicon','Identical pronunciation conventions','A fully published reference grammar'],
      ['Odziedziczona nazwa języka','Identyczne słownictwo mówione','Identyczne zasady wymowy','Kompletna opublikowana gramatyka'],
      ['Унаследованное название языка','Одинаковый словарь устной речи','Одинаковые нормы произношения','Полностью опубликованная грамматика']),
    tr('The name is inherited. Peterson’s production material documents a new, systematic film language.','Nazwa została odziedziczona. Materiały Petersona dokumentują rozbudowany, systematyczny język filmowy.','Название унаследовано. Материалы Питерсона документируют отдельно разработанный системный киноязык.')),
  written('pronunciation-length','sa-fadla','structure',
    tr('What does aa generally mark in Peterson’s romanisation?','Co zazwyczaj oznacza aa w transkrypcji Petersona?','Что обычно обозначает aa в транскрипции Питерсона?'),
    options(['A longer vowel','Two different vowels','A silent vowel','A stressed consonant'],['Dłuższą samogłoskę','Dwie różne samogłoski','Samogłoskę niemą','Akcentowaną spółgłoskę'],['Более долгий гласный','Два разных гласных','Непроизносимый гласный','Ударный согласный']),
    tr('The pronunciation guide pairs a with aa and instructs the reader to hold the latter longer.','Podręcznik zestawia a z aa. Druga forma oznacza dłuższą wymowę.','В руководстве a сопоставляется с aa. Вторая форма произносится дольше.'),0,[{source:'pronunciation',locator:'PDF p. 1 · A and Aa',claim:'pronunciation'}]),
  written('grammar-heart','ukrin','structure',
    tr('What can you safely conclude from the ukri and ukrin grammar examples alone?','Jaki wniosek można wyciągnąć z samych przykładów ukri i ukrin?','Какой вывод позволяют сделать сами примеры ukri и ukrin?'),
    options(['They attest two nouns with different meanings.','They prove -n always marks a heartbeat.','They show two spellings for one noun.','They establish a general plural ending.'],
      ['Poświadczają dwa rzeczowniki o różnych znaczeniach.','Dowodzą, że -n zawsze oznacza uderzenie serca.','Pokazują dwie pisownie jednego rzeczownika.','Ustalają ogólną końcówkę liczby mnogiej.'],
      ['Они подтверждают два существительных с разными значениями.','Они доказывают, что -n всегда означает удар сердца.','Они показывают два написания одного существительного.','Они устанавливают общее окончание множественного числа.']),
    tr('The table gives individually labelled forms. One comparison does not establish a productive rule.','Tabela podaje osobno opisane formy. Z jednego porównania nie wynika produktywna reguła.','Таблица приводит отдельно подписанные формы. Одно сопоставление не устанавливает продуктивного правила.')),
  written('pronunciation-source','shadaut','structure',
    tr('Which is a defensible way to use the shadaut entry?','Jak rzetelnie wykorzystać hasło shadaut?','Как обоснованно использовать статью shadaut?'),
    options(['Identify it as a term in the production grammar.','Claim it appears in the final subtitle track.','Use it as a verb to create a film quotation.','Infer the accent of every actor who speaks it.'],
      ['Wskazać je jako termin z gramatyki produkcyjnej.','Uznać, że występuje w ostatecznych napisach.','Użyć go jako czasownika do stworzenia cytatu z filmu.','Wywnioskować akcent każdego aktora, który je wypowiada.'],
      ['Указать его как термин из производственной грамматики.','Утверждать, что оно есть в окончательных субтитрах.','Использовать его как глагол, сочинив цитату из фильма.','Вывести акцент каждого произносящего его актёра.']),
    tr('The noun example validates the form and meaning. The final film and its subtitle tracks are separate evidence.','Przykład rzeczownika potwierdza formę i znaczenie. Gotowy film i jego napisy są odrębnymi źródłami.','Пример существительного подтверждает форму и значение. Готовый фильм и его субтитры — отдельные источники.')),
];

export type ReadingPiece = { text: Local<string> } | { entry: string };
export const readings = [
  { id:'supplies', collection:'before', spoiler:0, pieces:[
    {text:tr('At the shelter: ','Przy schronieniu: ','У укрытия: ')},
    {entry:'ekkeri'},
    {text:tr('. Beyond the entrance: ','. Za wejściem: ','. За входом: ')},
    {entry:'lek'},
    {text:tr('. Start with the difference.','. Zacznij od rozróżnienia tych dwóch słów.','. Начните с различия между ними.')},
  ]},
  { id:'inventory', collection:'desert', spoiler:0, pieces:[
    {text:tr('Three things to locate on the route: ','Trzy rzeczy do odnalezienia na trasie: ','Три вещи, которые нужно найти на маршруте: ')},
    {entry:'shadvi'},
    {text:tr(', ', ', ', ', ')},
    {entry:'ekkeri'},
    {text:tr(', and a ', ' oraz ', ' и ')},
    {entry:'dumin'},
    {text:tr('.', '.', '.')},
  ]},
] as const satisfies readonly {id:string;collection:Collection;spoiler:Level;pieces:readonly ReadingPiece[]}[];
