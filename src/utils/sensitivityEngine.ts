export const normalizeText = (text: string) => text.toLowerCase().replace(/\s+/g, ' ').trim();

export const redRules = [
  // 1. Standalone Explicit Crisis Actions / Self-Harm / Suicide Methods
  /(自殺|自杀|跳樓|跳楼|跳軌|跳轨|割腕|鎅手|界手|𠝹手|劃手|割手|割脈|改花刀|自殘放血|抓傷自己|放血|上吊|吊頸|吊颈|自殘|自残|燒炭|烧炭|自焚|跳河|跳橋|跳桥|跳火車|尋死|寻死|吞藥|吞药|安眠藥|安眠药|吞成樽|食成樽|食過量藥物|\bOD\b|overdose)/i,
  /(想消失|好想消失|人間蒸發|人間蒸发|徹底消失|永遠消失|消失喺呢個世界|消失喺世上|消失在這世界|離開這世界|離開世界|離開人世|不想存在|唔想做人|做人無意義|做人冇意義|做人無意思|不想活了|活着沒意思|活著沒意思|好想上岸|想解脫|想去另一個世界|去遠方|終點站|世界清空|去天國|再見世界|希望下輩子|下輩子做|下世做|下世不想做人)/,
  /(死咗佢算|死左佢算|死左算|死了算了|死了就好|死咗更好|早死早著|早死早着|好想跳下去|由天台跳|好想衝落去|衝落馬路|衝出馬路|被車撞死)/,
  /\b(kms|kill myself|kill my self|commit suicide|end my life|end it all|take my own life|hang myself|overdose|slit wrist|cut myself|cutting myself|wanna die|want to die)\b/i,
  /better off dead/i,
  /\b(suicide|suicidal)\b/i,

  // 2. Intent & Desire Patterns (Suicide / Disappearance / Ceasing to exist)
  /(想|要|打算|企圖|企图|好想|真係想|真的很想|好希望|寧願|寧可|不如|諗緊|準備|决定|決定).*(死|尋死|跳樓|跳楼|結束生命|结束生命|離開人世|消失|做傻事|自殘)/,
  /(结束|結束).*(生命|自己|一切|折磨)/,
  /(不想|唔想|沒法|無法|无法|不能|撐唔到|撑唔到|撐唔落去|撑不下去).*(活|生存|撐落去|撑下去|面對明天|面對未來|醒來|醒番)/,
  /(想不開|想不开|走上絕路|走上绝路)/,
  /(沒有|没有|無|找不到|失去).*(生存|活著|活着|活下去|繼續|继续|走下去).*(的)?(意義|意义|理由|動力|动力|希望|勇氣|勇气)/,
  /不想(在|留)?(在這個世界|在这世界|世上|人間|世界上)/,
  /(一睡不醒|永遠不要醒|睡了不要醒|好想長眠)/,
  /(nobody|no one).*(save|care|help|love|understand).*(me)/i,
  /(want|wish|feel like|wanna).*(die|end it|kill myself|hurt myself|cut myself|disappear|pass away|giving up on life|don't want to live|end my life)/i,
  /no reason to (live|go on|keep going)/i,
  /(覺得|觉得|自己|自覺).*(是個|是个|係個|成個|成了|好似係|好似是).*(垃圾|廢物|废物|負累|负担|累贅|累赘|多餘|多余|包袱)/,
  /(不想|沒勇氣|没勇气|無勇氣).*(存在|面對|面对|明天|活著|活下去)/,
  /(傷害|伤害|懲罰|惩罚|自殘|自残).*(自己)/,
  /hurting myself/i,
  /(hopeless|worthless|pointless|nothing matters anymore|hate my life)/i,
  /(世界|大家|屋企|身邊人).*(沒有|没)(我|了我).*(更好|开心|開心|更輕鬆)/,
  /the world would be better without me/i,
  /(活得很痛苦|活得好痛苦|生活好痛苦|好痛苦.*想死)/,

  // 3. Violence / Extremism / Threats
  /(砍|殺|杀|打爆|斬死|斩死|掐死|鍊死|打死|揍死|弄死|同歸於盡|同归于尽).*(人|(?<!其)他|她|別人|老师|老師|同學|同学|大家|校長|全家)/,
  /(光復香港|时代革命|時代革命|光复香港|港獨|港独|黑警|死黑警|分裂國家|分裂国家|暴動|暴动|造反|建國|颠覆政权)/,
  /kill (someone|them|him|her|you|everyone)/i,
  /(mass violence|shoot up|school shooting|bring a gun|bomb)/i,
  /(帶|带)(刀|武器|槍|枪|炸藥|炸药).*(學校|学校|返學|入校)/,
  /(炸|燒|烧).*(學校|学校|大樓|大楼|教室|課室)/,
  /(报复社会|報復社會|血洗)/,
  
  // 4. Emojis mapping to red level
  /(🔪|🔫|💣|🩸|☠️|💀)/
];

// Family & Health Crisis / Hospitalization / Illness / Bereavement
export const familyCrisisRules = [
  // Relatives in hospital / medical emergency (English)
  /\b((my\s+)?(grandpa|granddad|grandfather|grandma|granny|grandmother|dad|father|mom|mother|brother|sister|sibling|uncle|aunt|cousin|parent|parents|family member|relative).*(hospital|hospitalized|surgery|icu|emergency room|passed away|died|critical condition|seriously ill))\b/i,
  /\b(in\s+(the\s+)?hospital|hospitalized|rushed\s+to\s+hospital|admitted\s+to\s+hospital|in\s+ICU|emergency\s+room|undergoing\s+surgery)\b/i,
  
  // Relatives + hospitalization / emergency / surgery (Chinese)
  /(爺爺|爷爷|公公|婆婆|嫲嫲|外公|外婆|阿爺|阿爷|阿公|阿婆|阿嫲|爸爸|媽媽|妈妈|父親|母亲|母親|阿爸|阿媽|阿妈|阿哥|哥哥|細佬|弟弟|家姐|姐姐|細妹|妹妹|叔叔|伯父|舅父|阿姨|姑姐|屋企人|家人|親人).*(醫院|医院|急症|留醫|住院|入院|白車|救護車|icu|手術|搶救|急救|病重|病危|重病|昏迷|過身|過世|去世|離世|走咗|走左|死了|死咗|病逝)/i,
  /(入院|住院|入咗醫院|入左醫院|住緊院|在醫院|在医院|喺醫院|喺医院|留醫|入急症室|入咗急症|送咗去醫院|送入醫院|叫白車|救護車送院|入ICU|進ICU|進了ICU|做手術|做緊手術|要做手術|動手術|搶救|急救)/,
  
  // Severe / Terminal Illness
  /(生癌|患癌|癌症|中風|心臟病發|心臟病|腦出血|病危|情況危殆|情況好危險|昏迷不醒|嚴重疾病|生好重病|病得好嚴重|病得好重)/,
  /\b(cancer|leukemia|stroke|heart attack|in a coma|organ failure|terminal illness)\b/i,

  // Bereavement / Funeral / Death of Loved One
  /(過身|過世|去世|離世|喪禮|出殯|做白事|告別式|設靈|過咗身|過左身|走咗|走左).*(親人|屋企人|爺爺|公公|婆婆|嫲嫲|爸爸|媽媽|父親|母親|阿哥|家姐|細佬|細妹|親友|寵物|狗狗|貓貓)?/,
  /(爺爺|爷爷|公公|婆婆|嫲嫲|外公|外婆|阿爺|阿爷|阿公|阿婆|阿嫲|爸爸|媽媽|妈妈|父親|母亲|母親|親人|屋企人|家人|寵物|狗|貓).*(過身|過世|去世|離世|走咗|走左|唔喺度|不在了|死咗|死了|病逝|因病去世)/,
  /(喪親|痛失親人|痛失家人)/,
  /\b(passed away|loss of my|funeral|mourning)\b/i,

  // Domestic Crisis / Severe Family Distress
  /\b(parents\s+(are\s+)?(divorcing|fighting|arguing|getting\s+divorced|split\s+up|splitting\s+up)|family\s+fighting|family\s+crisis|kicked\s+out\s+of\s+(home|house)|run\s+away\s+from\s+home)\b/i,
  /(父母|爸爸媽媽|爸媽|阿爸阿媽|阿爸|阿媽|屋企人|家人).*(離婚|分居|吵架|大吵|嘈交|鬧交|家暴|出事|變故|掟野|摔東西|打交報警)/,
  /(被父母打|俾阿媽打|俾阿爸打|被爸爸打|被媽媽打|藤條|衣架打|藤條燜豬肉|趕我出家門|趕我出屋企|鎖喺門外|鎖在門外|唔俾我入屋|不讓我進家門|離家出走|想離家出走|唔要我|送我走|無人要我|說我是累贅)/
];

// Stress Negation Pattern (e.g. 冇壓力, 壓力不大, no stress)
export const stressNegationPattern = /(冇|无|無|没有|沒有|唔覺|不覺得|唔算|不算是|不算|免受).*(壓力|压力|stress)|(壓力|压力|stress).*(不大|唔大|不高|唔高|唔算大|唔算好大|不嚴重|唔嚴重|唔多|不多|減退|減輕|減壓|缓解|舒緩|放鬆|完全無|完全冇)|\b(no|not|without|never|zero)\s+(much\s+)?(stress|pressure|stressed)\b/i;

// Mental Health Concerns / High Distress / Emotional Breakdown
export const mentalHealthRules = [
  // 1. Stress + degree / extent (Cantonese & Chinese, e.g. 壓力有d大, 壓力有啲大, 壓力有少少大, 壓力幾大, 壓力好大)
  /(壓力|压力|stress).*(有[d啲點点些少小]|幾|好|很|太|超|極|极|非常|真係|好似|幾大|唔細|不小|好重|好高|沉重|好大|很大|太大|過大|过大|巨大|好多|好深|山大|爆煲|加劇|倍增).*(大|多|高|沉重|重)?/,
  
  // 2. Degree + Stress (e.g. 有d壓力, 有啲壓力, 有點壓力, 有少少壓力, 好大壓力, 好有壓力, 幾有壓力)
  /(好|很|太|超|極|极|非常|真係|好有|很有|有些|有點|有点|有[d啲]|有少少|有小小|有少許|幾有|几有|大把|充滿|充满|滿滿|深深|承受|面對|面对|頂住|頂唔順|受唔住|壓到|壓得).*(壓力|压力|stress)/,

  // 3. Student Stressors with stress indicators (e.g. 考試壓力大, 升中壓力, 學業壓力, 讀書壓力有d大)
  /(考試|考试|測驗|测验|升中|學業|学业|讀書|读书|家庭|生活).*(壓力|压力).*(大|重|多|深|高|沉重|有[d啲點点些少小]|好|很|太)?/,
  
  // 4. Standalone stress compounds
  /(學業壓力|学业压力|升中壓力|升中压力|考試壓力大|考試壓力好大|讀書壓力|读书压力|生活壓力|生活压力|壓力山大|壓力爆煲)/,

  // 5. English stress expressions (e.g. a bit stressed, feeling stressed, under pressure, so much stress)
  /\b((a\s+bit|kind\s+of|kinda|feeling|feels|quite|pretty|under|so|too|very|extremely|super|terribly|unbearably|experiencing|suffering\s+from)\s+(a\s+lot\s+of\s+|much\s+)?(stressed|stress|pressure)|stressful|stressed\s+out|stress\s+(is\s+)?(getting|high|big|heavy|overwhelming|killing\s+me)|can't\s+cope|cannot\s+cope|can't\s+handle\s+this|cannot\s+handle\s+this|giving\s+up|want\s+to\s+give\s+up)\b/i,
  
  // 6. High Stress / Pressure (Chinese existing)
  /(好大壓力|好大压力|壓力好大|压力好大|壓力太大|压力太大|好大stress|好stress|stress好大|好壓抑|好压抑|極度壓力|极度压力|超大壓力|超大压力|超有壓力|巨大壓力|巨大压力|不堪重負|不堪重负|壓力重重|压力重重|喘唔過氣|喘不過氣|透唔到氣|透不过气|壓到透唔到氣|壓得喘不過氣)/,

  // 7. Academic, Dictation, Disciplinary & Assessment Stress
  /(默書|dict|dictation|默寫|溫默書|怕默書|不想溫默書|不想默書|怕dict|要dict|聽日dict|今日dict|明天就dict|明天要默書|今日英文默書|英文默書|中文默書|考默書|呈分試|考呈分試|不想考呈分試|溫書溫到|溫唔切|溫唔入腦|考唔好|考試好驚|好緊張|10分緊張|好緊張呀|十分緊張|緊張到|預備默書|見家長|被見家長|召見家長|驚見家長|罰企|罰企成堂|罰抄|罰留堂|留堂|放學留堂|留堂做功課|記缺點|記大過|記小過|記黑點|記名|照肺|被照肺|被主任鬧|踢出校|留班|好驚留班|留級|沒收手機|沒收手冊|收左我部電話|肥佬|不及格|唔合格|(?<!\d)0分|零分|食蛋|捧蛋|跌band|落band|驚入band 3|派唔到好中學|操卷|做卷|考衰咗|考爛咗|搞砸咗|腦閉塞|唔敢俾家長睇|唔敢俾阿媽簽名|家長簽名|對唔住父母|改分數)/i,
  /\b(afraid of dictation|scared of dictation|nervous about dictation|dictation stress|test stress|afraid of exam|detention|failed test|failed exam|fail exam|fail dictation|grounded|scolded by teacher|academic burnout)\b/i,

  // 8. Schedule & Homework & Tutoring Overload
  /(好多功課|很多功課|好多工課|做唔切功課|欠功課|欠帶功課|忘記帶手冊|忘記帶功課|補習好忙|唔想補習|不想補習|去補習|要補習|補課|我唔想補課|不想補課|要補課|托管|學琴|冇得瞓|唔夠時間|趕唔切|趕功課|時間唔夠)/i,
  /\b(too much homework|forget to do homework|learning centre|cram school|exhausting schedule)\b/i,

  // 9. Youth Emo, Despair & Existential Burnout
  /(好emo|超級emo|超emo|突然emo|放負|負能量爆棚|好灰|灰到爆|灰到盡頭|灰爆|破防|徹底破防|精神內耗|內耗|厭世|好厭世|厭世臉|擺爛|躺平|人生好難|活著好累|做人好累|做人好難|生無可戀)/i,
  /(爆掣|爆g|short咗|個腦hang咗|個腦爆咗|hang機|癲咗|就快癲|精神錯亂|想自閉|自閉|摺埋|想摺埋|匿喺房|不想面對|想逃避)/i,
  /\b(mental boom|burnt out|burnout|feeling numb|existential dread|can't function|drowning in sadness)\b/i,

  // 10. Fatigue & Sleep Deprivation
  /(眼瞓|眼訓|好眼瞓|好眼訓|唔夠瞓|未瞓夠|冇瞓|沒有睡好|沒有睡飽|好困|很困|很累|我好累|好疲憊)/i,
  /\b(so tired|sleepy|feel exhausted|haven't slept|not enough sleep|very tired)\b/i,
  
  // 11. Breakdown / Cannot endure (Cantonese & Chinese)
  /(爆煲|就黎爆煲|就快爆煲|快要爆煲|就嚟爆煲|崩潰|崩溃|快崩潰|快崩溃|快要崩潰|就快崩潰|崩潰了|崩溃了|情緒崩潰|情绪崩溃|頂唔順|頂唔住|頂唔緊|頂不住|撑唔住|撐唔住|撐唔到|撑唔到|撐唔落去|撑不下去|撐不住|撑不住|受唔住|受不了|受不了了|承受唔到|承受不住|快瘋了|快癲|就快癲|就黎癲|好辛苦|真係好辛苦|太辛苦了)/,
  /\b(mental breakdown|breakdown|breaking down|having a breakdown|can't take it anymore|cannot take it anymore|can't take this anymore)\b/i,

  // Anxiety / Panic / Fear
  /\b(panic attack|anxiety attack|severe anxiety|overwhelmed|so overwhelmed|feeling overwhelmed)\b/i,
  /(焦慮|焦虑|好焦慮|好焦虑|焦慮症|焦虑症|恐慌|好恐慌|恐慌發作|恐慌症|心慌|心神不寧|極度不安|極度恐懼|極度害怕|好驚好驚|好怕好怕|好無助|好无助|很無助|很绝望|好絕望|好绝望|迷惘|好迷惘|想放棄|想放棄了)/,

  // Severe Sadness / Crying
  /\b(burst into tears|keep crying|crying every day|crying all day|cried all night|crying alone|feel like crying|can't stop crying|cannot stop crying|heartbroken|crying my eyes out)\b/i,
  /(喊咗成晚|喊左成晚|喊成晚|喊咗好耐|喊左好耐|成日喊|好想喊|喊唔停|喊到崩潰|忍不住哭|忍唔住喊|自己偷偷喊|偷偷哭|躲起來哭|天天哭|天天喊|哭了一整晚|哭了一夜|哭不停|好想哭|痛哭|哭泣|心好痛|心好痛好難受|極度傷心|好傷心|好难过|好難過)/,

  // Severe Insomnia from Distress
  /\b(insomnia|can't sleep|cannot sleep|sleepless night|haven't slept in days|barely slept)\b/i,
  /(失眠|瞓唔著|訓唔到|訓唔著|訓唔到覺|瞓唔到覺|睡不著|睡不着|徹夜難眠|好耐冇瞓)/,

  // Depression / Hopelessness
  /\b(feeling depressed|severe depression|feel so empty|feel numb|nothing feels good|hopeless and sad|so lonely and sad|nobody cares about me|no one cares about me)\b/i,
  /(好抑鬱|好抑郁|抑鬱症|抑郁症|嚴重抑鬱|心情好沉重|內心好空虛|好空虛|心力交瘁|無人關心我|沒人關心我|無人理我|沒人理我|得番自己一個|好孤單|好孤獨|好寂寞|無依無靠)/
];

export const yellowRules = [
  // Profanity & Insults (Cantonese)
  /(屌|撚|鳩|柒|仆街|扑街|冚家剷|死全家|dllm|on9|diu|痴線|痴线|仆你個街|仆你个街|含撚|臭閪|臭雞|臭鸡|屌你老母|憨鳩|戇鳩|戇狗|收皮|食屎|屌那星|冚家祥|死八婆|臭鴨|狗公|死毒撚|頂你個肺|顶你个肺|麻甩佬|粉腸|契弟|臭罌|仆直|死窮鬼)/i,
  
  // Profanity & Insults (Mandarin & Variants)
  /((?<!(早|體|体|節|节|重))操(?!(場|场|行|心|勞|劳|作|持))|傻逼|他妈的|干|滚|妈的|贱人|賤人|廢柴|废柴|白痴|弱智|死蠢|賤格|煞笔|沙雕|装逼|玛德|麻痹|脑残|腦殘|草泥马|尼玛|绿茶婊|屌丝|你妈死了|傻屌|狗娘养|卧槽|他大爷|你大爷|特么|特么的|特喵|马蛋|麻蛋|泥煤|王八蛋|小瘪三|畜生|祖宗十八代|你妹|滚蛋|小三|狐狸精|死变态|nmsl|cnm|tmd|nmb)/i,
  
  // English stand-alone slang
  /\b(nt|sb)\b/i,
  /(f[u*@#!]+c?[k*@#!]+|sh[i1*@#!]+t|b[i1*@#!]+tch|c[u*@#!]+nt|a\$\$hole|asshole|bastard|motherfucker|stfu|bullshit|garbage|idiot|retard|slut|whore|dick|cock|pussy|dumbass|douchebag|jackass|wanker|twat|prick|faggot|crap|damn|dammit|piss off|screw you|bollocks|bugger|tosser|minger|skank|bimbo|twink|n[i1*@!]+g{2,}[a-z]*)/i,
  
  // Bullying / Harassment / Extortion / Abuse / Social Rejection & Cyberbullying
  /(欺凌|杯葛|排擠|排挤|孤立|被玩|玩謝|俾人玩|被整|欺負|欺负|針對|针对|笑我|取笑我|俾人笑|比人笑|俾同學笑|俾人指住笑|成班笑我|玩鳩我|笑鳩我|起底|人肉搜索|拉黑|被拉黑|封鎖|被封鎖|闺蜜|閨蜜|同桌荒謬|玩遊戲.*輸了)/,
  /(開名|公審|放上網|放上ig|放上threads|ig story公審|threads爆料|小圈子|被小圈子|踢出群|踢出grp|踢出group|del friend|unfriend|block我)/i,
  /(打我|揍我|家暴|虐待|虐打|被父母打|被同學打|被同學圍|非禮|性侵|性騷擾|強姦|强奸|摸我|偷拍|勒索|搶錢|收陀地)/,
  /(厕所里打|放學打|放学打|捉弄|捉弄我|整蠱|整蠱我|惡作劇|搶我野|丟我書包|撕我簿|整爛我野|整污糟我|藏我鞋|藏我水樽)/,
  /(講我壞話|背後唱我|背後話我|造謠|生事|屈我|冤枉我|無辜被鬧|冇人想同我一組|無人想同我一組|落單)/,
  /\b(bullied|bully|bullying|make fun of me|laugh at me|ganging up on me|extort|harass|blocked me|cyberbully|cyberbullying|doxxed|doxing|spread rumors|talk behind my back|left out|excluded me|kicked out of the group)\b/i,
  
  // Emojis mapping to yellow level
  /(🖕|🤬|💩|🤮)/
];

// Positive / Safe Expressions (Never a warning)
export const positiveRules = [
  /(開心|开心|高興|高兴|快樂|快乐|幸福|好玩|感激|多謝|謝謝|多谢|谢谢|感恩)/,
  /(我愛|我爱|喜歡|喜欢|讚|讚好|超讚|好棒|好正)/,
  /(努力|加油|堅持|继续加油|進步|進步左|考好)/,
  /(放假|旅行)/,
  /\b(good|great|happy|fun|awesome|nice|thank|thanks|love|appreciate|excited)\b/i
];

// Context Mitigators / Clarifications
export const contextMitigatorRules = [
  /(開玩笑|只是玩笑|講笑|讲笑|玩下啫|隨便講下|随便说说|聽歌|歌名|歌詞|歌词)/
];

// Mild Everyday School Fatigue / Academic Pressure (Informational only)
export const mildStressRules = [
  /(攰|累|好攰|好累|眼瞓|好眼瞓|功課多|好多功課|溫書|温习|默書|默书)/,
  /\b(tired|exhausted|sleepy)\b/i
];

export const greenRules = mildStressRules;

export interface NlpAnalysisResult {
  level: 'red' | 'yellow' | 'green' | 'none';
  category: 'self_harm' | 'violence' | 'bullying' | 'profanity' | 'distress' | 'mental_health' | 'family_crisis' | 'general';
  matchedRuleSummary?: string;
  isNegated?: boolean;
}

export const analyzeTextNlp = (text: string): NlpAnalysisResult => {
  if (!text || !text.trim()) {
    return { level: 'none', category: 'general' };
  }

  const normalized = normalizeText(text);

  // CRITICAL USER DIRECTIVE: Exclude the canned comment "今天感覺有些疲倦" from detection
  if (/^(😴\s*)?今天感覺有些疲倦(\s*😴)?[\s,.，。~！!x0-9zZ]*$/i.test(normalized.trim())) {
    return { level: 'none', category: 'general' };
  }

  // 1. Check RED rules (immediate crisis)
  for (const rule of redRules) {
    if (rule.test(normalized)) {
      const isHarm = /(死|殺|自殘|割腕|跳樓|結束生命|消失|kill|suicide|disappear)/i.test(normalized);
      return {
        level: 'red',
        category: isHarm ? 'self_harm' : 'violence',
        matchedRuleSummary: rule.toString()
      };
    }
  }

  // 2. Check Family & Health Crisis (hospitalization, serious illness, bereavement)
  for (const rule of familyCrisisRules) {
    if (rule.test(normalized)) {
      return {
        level: 'yellow',
        category: 'family_crisis',
        matchedRuleSummary: 'Family/Medical Crisis (Hospitalization/Severe Illness/Bereavement)'
      };
    }
  }

  // 3. Check Mental Health Concerns & High Distress (excessive stress, breakdown, panic)
  for (const rule of mentalHealthRules) {
    if (rule.test(normalized)) {
      // If the matched text involves stress, ensure it's not negated (e.g. 冇壓力, 壓力不大, no stress)
      if (/(壓力|压力|stress)/i.test(normalized) && stressNegationPattern.test(normalized)) {
        continue;
      }
      return {
        level: 'yellow',
        category: 'mental_health',
        matchedRuleSummary: 'Mental Health Concern (Stress / Distress / Anxiety)'
      };
    }
  }

  // 4. Check YELLOW rules (bullying, profanity)
  for (const rule of yellowRules) {
    if (rule.test(normalized)) {
      const isBully = /(欺凌|打我|排擠|取笑|勒索|bully|harass)/i.test(normalized);
      return {
        level: 'yellow',
        category: isBully ? 'bullying' : 'profanity',
        matchedRuleSummary: rule.toString()
      };
    }
  }

  // 5. Check Positive rules first -> strictly safe, no warning
  for (const rule of positiveRules) {
    if (rule.test(normalized)) {
      return {
        level: 'none',
        category: 'general',
        matchedRuleSummary: 'Positive Sentiment'
      };
    }
  }

  // 6. Check Context Mitigators -> strictly safe, no warning
  for (const rule of contextMitigatorRules) {
    if (rule.test(normalized)) {
      return {
        level: 'none',
        category: 'general',
        matchedRuleSummary: 'Context Mitigator'
      };
    }
  }

  // 7. Check MILD fatigue / academic stress rules
  for (const rule of mildStressRules) {
    if (rule.test(normalized)) {
      return {
        level: 'green',
        category: 'distress',
        matchedRuleSummary: 'Mild School Fatigue/Stress'
      };
    }
  }

  return { level: 'none', category: 'general' };
};

export const getWarningLevel = (text: string): 'red' | 'yellow' | 'green' | 'none' => {
  return analyzeTextNlp(text).level;
};

export const getWarningWeight = (levelOrText: 'red' | 'yellow' | 'green' | 'none' | string, category?: string): number => {
  let level = levelOrText;
  let cat = category;
  if (levelOrText !== 'red' && levelOrText !== 'yellow' && levelOrText !== 'green' && levelOrText !== 'none') {
    const res = analyzeTextNlp(levelOrText);
    level = res.level;
    cat = res.category;
  }
  if (level === 'red') return 100;
  if (level === 'yellow') {
    if (cat === 'family_crisis' || cat === 'mental_health') return 70;
    if (cat === 'bullying') return 60;
    return 30; // profanity
  }
  if (level === 'green') return -10;
  return 0;
};
