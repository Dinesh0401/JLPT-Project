-- ============================================================
-- AI Japanese Learning Platform — Seed Data
-- Migration: 002_seed_data.sql
-- Run order: 2nd (after schema)
-- ============================================================

-- ─────────────────────────────────────────────────────────────
-- N5 Vocabulary
-- ─────────────────────────────────────────────────────────────

INSERT INTO vocabulary (word, reading, meaning_en, meaning_tanglish, example_sentence, example_reading, example_meaning, level, part_of_speech) VALUES
('食べる',  'たべる',      'To eat',           'Saappidu — "Saapadu" nu Tamil-la solluvom maari!',        '毎日、朝ごはんを食べます。',      'まいにち、あさごはんをたべます。', 'Every day I eat breakfast.',        'N5', 'verb'),
('飲む',    'のむ',        'To drink',         'Kudikka — "Tanneer kudikka" pola irukku!',                '水を飲みます。',                  'みずをのみます。',               'I drink water.',                    'N5', 'verb'),
('見る',    'みる',        'To see / watch',   'Paakka — TV paakka mathiri!',                            'テレビを見ます。',                'テレビをみます。',                'I watch TV.',                       'N5', 'verb'),
('聞く',    'きく',        'To listen / ask',  'Kekka — "Kelungal" nu solra maari!',                     '音楽を聞きます。',                'おんがくをききます。',            'I listen to music.',                'N5', 'verb'),
('行く',    'いく',        'To go',            'Poganum — "Pogalaam" nu solluvaanga!',                    '学校に行きます。',                'がっこうにいきます。',            'I go to school.',                   'N5', 'verb'),
('来る',    'くる',        'To come',          'Vaa — "Vaa da" nu friend-ah koopidarom!',                 '友達が来ます。',                  'ともだちがきます。',              'My friend is coming.',              'N5', 'verb'),
('する',    'する',        'To do',            'Pannu — "Enna panra?" nu kekara maari!',                  '宿題をします。',                  'しゅくだいをします。',            'I do homework.',                    'N5', 'verb'),
('ある',    'ある',        'To have / exist (things)', 'Irukku — "Petti irukka?" nu kekara maari!',      '本があります。',                  'ほんがあります。',                'There is a book.',                  'N5', 'verb'),
('いる',    'いる',        'To be / exist (people/animals)', 'Irukka — "Avan irukkan" pola!',           '猫がいます。',                   'ねこがいます。',                  'There is a cat.',                   'N5', 'verb'),
('分かる',  'わかる',      'To understand',    'Puriyudhu — "Puriyudhaa?" nu kekara mathiri!',            '日本語が分かります。',             'にほんごがわかります。',          'I understand Japanese.',            'N5', 'verb'),
('水',      'みず',        'Water',            'Tanneer — "Tanneer kudunga" nu solluvaanga!',             '水を飲みます。',                  'みずをのみます。',                'I drink water.',                    'N5', 'noun'),
('本',      'ほん',        'Book',             'Puttakam — "Puttakam padikarom" nu solluvaanga!',         '本を読みます。',                  'ほんをよみます。',                'I read a book.',                    'N5', 'noun'),
('学校',    'がっこう',    'School',           'School — Namma school mathiri dhan!',                     '学校に行きます。',                'がっこうにいきます。',            'I go to school.',                   'N5', 'noun'),
('先生',    'せんせい',    'Teacher',          'Aasiryar — "Aasiryar varuvaanga" nu solluvaanga!',        '先生が来ます。',                  'せんせいがきます。',              'The teacher is coming.',            'N5', 'noun'),
('友達',    'ともだち',    'Friend',           'Nanban — "Nanban vantaan" pola!',                         '友達と遊びます。',                'ともだちとあそびます。',          'I play with my friend.',            'N5', 'noun'),
('家',      'いえ',        'House / Home',     'Veedu — "Veetuku poo" nu solluvaanga!',                   '家に帰ります。',                  'いえにかえります。',              'I return home.',                    'N5', 'noun'),
('車',      'くるま',      'Car',              'Car — Namma car mathiri dhan!',                           '車で行きます。',                  'くるまでいきます。',              'I go by car.',                      'N5', 'noun'),
('電話',    'でんわ',      'Telephone',        'Phone — "Phone pannu" nu solluvaanga!',                   '電話をします。',                  'でんわをします。',                'I make a phone call.',              'N5', 'noun'),
('大きい',  'おおきい',    'Big / Large',      'Periya — "Periya veedu" pola!',                           '大きい犬がいます。',              'おおきいいぬがいます。',          'There is a big dog.',               'N5', 'adjective'),
('小さい',  'ちいさい',    'Small / Little',   'Chinna — "Chinna pasanga" pola!',                         '小さい猫がいます。',              'ちいさいねこがいます。',          'There is a small cat.',             'N5', 'adjective'),
-- N4 Vocabulary
('仕事',    'しごと',      'Work / Job',       'Velai — "Velai paar" nu solluvaanga!',                    '仕事をします。',                  'しごとをします。',                'I work.',                           'N4', 'noun'),
('電車',    'でんしゃ',    'Train',            'Rail — Chennai rail pola Japan-lum rail irukku!',         '電車で行きます。',                'でんしゃでいきます。',            'I go by train.',                    'N4', 'noun'),
('駅',      'えき',        'Train station',    'Station — "Station-la irukken" pola!',                    '駅で会いましょう。',              'えきであいましょう。',            'Let''s meet at the station.',       'N4', 'noun'),
('病院',    'びょういん',  'Hospital',         'Hospital — "Hospital poga venaam" nu hope pannuvom!',     '病院に行きます。',                'びょういんにいきます。',          'I go to the hospital.',             'N4', 'noun'),
('薬',      'くすり',      'Medicine',         'Marundhu — "Marundhu saappidu" nu amma solluvaanga!',     '薬を飲みます。',                  'くすりをのみます。',              'I take medicine.',                  'N4', 'noun'),
('地図',    'ちず',        'Map',              'Map — "Map paaru" nu solluvaanga!',                       '地図を見ます。',                  'ちずをみます。',                  'I look at the map.',                'N4', 'noun'),
('旅行',    'りょこう',    'Travel / Trip',    'Travel — "Travel poga irukken" nu excited-ah solluvaanga!','旅行が好きです。',               'りょこうがすきです。',            'I like traveling.',                 'N4', 'noun'),
('料理',    'りょうり',    'Cooking / Cuisine','Samayal — "Samayal panren" nu solvom!',                   '料理をします。',                  'りょうりをします。',              'I cook.',                           'N4', 'noun'),
('天気',    'てんき',      'Weather',          'Weather — "Weather seri illai" nu complain pannuvom!',    '今日の天気はいいです。',           'きょうのてんきはいいです。',       'Today''s weather is nice.',         'N4', 'noun'),
('練習',    'れんしゅう',  'Practice',         'Practice — "Practice pannama irukathey" nu coach solluvaanga!', '毎日練習します。',          'まいにちれんしゅうします。',       'I practice every day.',             'N4', 'noun'),
-- N3 Vocabulary
('経験',    'けいけん',    'Experience',       'Anubavam — "Anubavam mukkiyam" nu solluvaanga!',          '経験が大切です。',                'けいけんがたいせつです。',        'Experience is important.',          'N3', 'noun'),
('文化',    'ぶんか',      'Culture',          'Kalacharam — "Namma kalacharam" pola!',                   '日本の文化が好きです。',           'にほんのぶんかがすきです。',       'I like Japanese culture.',          'N3', 'noun'),
('環境',    'かんきょう',  'Environment',      'Suzhal — "Suzhalai kaapom" nu eco-friendly aanom!',       '環境を守ります。',                'かんきょうをまもります。',        'We protect the environment.',       'N3', 'noun'),
('社会',    'しゃかい',    'Society',          'Samooham — "Samooha sevaiyil" part aarom!',               '社会に貢献します。',              'しゃかいにこうけんします。',       'I contribute to society.',          'N3', 'noun'),
('感情',    'かんじょう',  'Emotion / Feeling','Unarchi — "Unarchi vegam" nu solluvaanga!',               '感情を表します。',                'かんじょうをあらわします。',       'I express my emotions.',            'N3', 'noun')
ON CONFLICT DO NOTHING;

-- ─────────────────────────────────────────────────────────────
-- Grammar Rules
-- ─────────────────────────────────────────────────────────────

INSERT INTO grammar_rules (rule, meaning, explanation_en, explanation_tanglish, formation, example_sentence, example_reading, example_meaning, level) VALUES
('〜てください',       'Please do ~',
 'Used to make polite requests. Attach て-form of verb + ください.',
 '"Pannu" nu politely kekka use pannuvom. "Vaarunga, Utkaarunga" nu solra maari!',
 'Verb (て-form) + ください',
 'ここに書いてください。', 'ここにかいてください。', 'Please write here.', 'N5'),

('〜たいです',         'I want to ~',
 'Expresses desire to do something. Drop the ます ending and add たいです.',
 '"Vendum" nu desire express pannuvom. "Japan poga vendum" nu solvom!',
 'Verb stem + たいです',
 '日本に行きたいです。', 'にほんにいきたいです。', 'I want to go to Japan.', 'N5'),

('〜ている',           'Is doing ~ / has done ~',
 'Expresses an ongoing action or a resulting state. Te-form + いる.',
 'Continuing action — "pannitu irukkaan" nu solra maari! "Saappitu irukken" pola.',
 'Verb (て-form) + いる',
 '彼女は本を読んでいます。', 'かのじょはほんをよんでいます。', 'She is reading a book.', 'N4'),

('〜なければならない', 'Must / Have to ~',
 'Expresses strong obligation. Negative conditional form + ならない.',
 '"Pannane aagum" — compulsory! "Poga vendiyadhu thavirkka mudiyaadhu" pola!',
 'Verb (ない-form) → なければならない',
 '宿題をしなければならない。', 'しゅくだいをしなければならない。', 'I must do my homework.', 'N4'),

('〜てもいいです',     'It is OK to ~ / May I ~?',
 'Expresses permission. Te-form + もいいです.',
 '"Pannalama?" nu permission kekka — "Sappidlama?" nu kekra maari!',
 'Verb (て-form) + もいいです',
 'ここに座ってもいいですか？', 'ここにすわってもいいですか？', 'May I sit here?', 'N4'),

('〜ほうがいい',       'It is better to ~ / You should ~',
 'Gives advice or recommendation. Past tense verb + ほうがいい.',
 'Advice kudukkum podhu — "Nee doctor kitte poga nalla irukum" nu solvom!',
 'Verb (past/plain) + ほうがいい',
 '早く寝たほうがいいです。', 'はやくねたほうがいいです。', 'You should sleep early.', 'N4'),

('〜らしい',           'Seems like ~ / Apparently ~',
 'Indicates inference from evidence or hearsay. Attaches to plain form.',
 '"Kelvi pattathai" convey pannuvom — "Avaanga varuvanga solranga" pola!',
 'Verb / Noun / Adj (plain form) + らしい',
 '明日は雨らしい。', 'あしたはあめらしい。', 'Apparently it will rain tomorrow.', 'N3'),

('〜ようにする',       'Try to ~ / Make an effort to ~',
 'Expresses making an effort or trying to do something habitually.',
 'Effort panra — "Thittam podi vazhakkama irukkanum" nu solvom!',
 'Verb (dictionary form) + ようにする',
 '毎日運動するようにしています。', 'まいにちうんどうするようにしています。', 'I try to exercise every day.', 'N3'),

('〜に対して',         'Toward ~ / Regarding ~ / Against ~',
 'Expresses direction of action or attitude toward something.',
 '"Pathi" nu solra maari — "Ithukku pathandha" nu express pannuvom!',
 'Noun + に対して',
 '環境問題に対して関心があります。', 'かんきょうもんだいにたいしてかんしんがあります。', 'I have concern regarding environmental issues.', 'N3'),

('〜わけではない',     'It does not mean ~ / It is not the case that ~',
 'Negates a general assumption. Used for nuanced negation.',
 '"Apdi ilaadhu" nu politely deny pannuvom — misunderstanding clear pannuvom!',
 'Plain form + わけではない',
 '嫌いなわけではありません。', 'きらいなわけではありません。', 'It''s not that I dislike it.', 'N3')
ON CONFLICT DO NOTHING;

-- ─────────────────────────────────────────────────────────────
-- JLPT Questions
-- ─────────────────────────────────────────────────────────────

INSERT INTO jlpt_questions (question, option_a, option_b, option_c, option_d, correct_answer, explanation, level, type) VALUES
-- N5 Vocabulary
('毎朝、コーヒーを___。\n(Every morning, I ___ coffee.)',
 '飲みます', '食べます', '見ます', '行きます', 'A',
 '飲む (nomu) means "to drink". Coffee is a liquid, so 飲む is correct.', 'N5', 'vocabulary'),

('___はどこですか？トイレを探しています。\n(Where is the ___? I am looking for the restroom.)',
 'トイレ', '電話', '本', '車', 'A',
 'トイレ (toire) means "restroom/toilet". The sentence says トイレを探している (looking for a restroom).', 'N5', 'vocabulary'),

('これは___です。私の本ではありません。\n(This is ___. It is not my book.)',
 'あなたの本', '私の本', '先生の車', '友達の電話', 'A',
 'The sentence says it is NOT my book, so it must be someone else''s — あなたの本 (your book).', 'N5', 'grammar'),

('「すみません」の意味は何ですか？',
 'Excuse me / I am sorry', 'Thank you', 'Good morning', 'Goodbye', 'A',
 'すみません (sumimasen) means "excuse me" or "I am sorry".', 'N5', 'vocabulary'),

('駅___行きます。 (I go ___ the station.)',
 'に', 'で', 'が', 'も', 'A',
 'The particle に (ni) marks direction of movement — "going TO the station".', 'N5', 'grammar'),

-- N4 Grammar
('もっと練習した___いいです。(You ___ practice more.)',
 'ほうが', 'ために', 'ように', 'まで', 'A',
 '〜ほうがいい is used to give advice: "It would be better to..."', 'N4', 'grammar'),

('「友達が来る」の正しい読み方は何ですか？',
 'ともだちがくる', 'ゆうじんがくる', 'ともだちがいく', 'ゆうじんがいく', 'A',
 '友達 = ともだち (friend), 来る = くる (to come).', 'N4', 'vocabulary'),

('毎日運動する___しています。(I ___ to exercise every day.)',
 'ように', 'だけ', 'まで', 'ほど', 'A',
 '〜ようにする means "to make an effort to do / try to do".', 'N4', 'grammar'),

('病院に___なければなりません。(I ___ go to the hospital.)',
 '行か', '行き', '行く', '行って', 'A',
 '〜なければならない: negative conditional form — 行く → 行かない → 行かなければならない.', 'N4', 'grammar'),

('「旅行」の意味は何ですか？',
 'Travel / Trip', 'Cooking', 'Weather', 'Practice', 'A',
 '旅行 (ryokou) means "travel" or "trip".', 'N4', 'vocabulary'),

-- N3 Questions
('彼はその問題に___、何も言わなかった。(He said nothing ___ that issue.)',
 'に対して', 'によって', 'に関して', 'として', 'A',
 'に対して (ni taishite) means "toward / regarding / in response to".', 'N3', 'grammar'),

('嫌い___わけではありません。(It ___ that I dislike it.)',
 'な', 'に', 'の', 'が', 'A',
 '〜わけではない negates an assumption: "It is not the case that..."', 'N3', 'grammar'),

('「感情」の意味は何ですか？',
 'Emotion / Feeling', 'Experience', 'Society', 'Environment', 'A',
 '感情 (kanjou) means "emotion" or "feeling".', 'N3', 'vocabulary'),

('明日は試験___らしい。(It seems there ___ an exam tomorrow.)',
 'が', 'に', 'で', 'も', 'A',
 '〜らしい attaches to plain forms to express "apparently" or "it seems like".', 'N3', 'grammar'),

('環境を___ために、ゴミを分けます。(We sort garbage ___ protect the environment.)',
 '守る', '守って', '守り', '守った', 'A',
 '〜ために (tame ni) means "in order to". It follows the dictionary form of the verb.', 'N3', 'grammar'),

-- N2 Questions
('彼女はまるで日本人の___日本語を話す。\n(She speaks Japanese ___ she were a native.)',
 'ように', 'らしく', 'みたいに', 'ほど', 'A',
 '〜ように (you ni) is used for comparisons: "just like" or "as if".', 'N2', 'grammar'),

('新しくできたレストランは、___高かった。\n(The newly opened restaurant was ___ expensive.)',
 '予想以上に', '予想のように', '予想に反して', '予想通りに', 'A',
 '予想以上に (yosou ijou ni) means "more than expected".', 'N2', 'vocabulary'),

('この薬は、___飲まなければなりません。\n(This medicine ___ be taken after meals.)',
 '食後に', '食事で', '食べた後', 'ご飯に', 'A',
 '食後に (shokugo ni) is the formal way to say "after meals".', 'N2', 'vocabulary')
ON CONFLICT DO NOTHING;
