// Local Arabic food list. Used when the model is unavailable or unsure,
// and for manual search. Values are per the listed portion.
const FOODS = [
  // ===== مصري =====
  { id:'koshary', ar:'كشري', en:'Koshary', aliases:['كشرى','كشري بالصوص'], portion:'طبق متوسط', grams:350, kcal:550, p:18, c:100, f:8, tag:'eg' },
  { id:'ful', ar:'فول مدمس', en:'Ful medames', aliases:['فول','فول بالزيت'], portion:'طبق', grams:250, kcal:330, p:18, c:40, f:10, tag:'eg' },
  { id:'taameya', ar:'طعمية', en:"Ta'meya (falafel)", aliases:['فلافل','طعميه'], portion:'٤ أقراص', grams:120, kcal:300, p:9, c:22, f:19, tag:'eg' },
  { id:'molokhia', ar:'ملوخية', en:'Molokhia', aliases:['ملوخيه','ملوخية بالفراخ'], portion:'طبق', grams:250, kcal:180, p:8, c:12, f:11, tag:'eg' },
  { id:'rice', ar:'أرز أبيض', en:'White rice', aliases:['رز','ارز','أرز'], portion:'طبق', grams:200, kcal:260, p:5, c:56, f:1, tag:'eg' },
  { id:'bechamel', ar:'مكرونة بالبشاميل', en:'Pasta bechamel', aliases:['بشاميل','مكرونه بشاميل'], portion:'طبق', grams:350, kcal:620, p:24, c:60, f:30, tag:'eg' },
  { id:'mahshi', ar:'محشي ورق عنب', en:'Stuffed vine leaves', aliases:['محشي','ورق عنب'], portion:'٦ قطع', grams:200, kcal:340, p:7, c:45, f:14, tag:'eg' },
  { id:'fattah', ar:'فتة', en:'Fattah', aliases:['فتة باللحمة','فتّه'], portion:'طبق', grams:350, kcal:610, p:25, c:55, f:30, tag:'eg' },
  { id:'hamam', ar:'حمام محشي', en:'Stuffed pigeon', aliases:['حمام'], portion:'حبة', grams:250, kcal:480, p:30, c:20, f:30, tag:'eg' },
  { id:'reqaq', ar:'رقاق باللحمة', en:'Raqaq', aliases:['رقاق','رقاق باللحمه'], portion:'قطعة', grams:200, kcal:480, p:18, c:40, f:26, tag:'eg' },
  { id:'mesaah', ar:'مسقعة', en:'Moussaka', aliases:['مسقعه','باذنجان بالبشاميل'], portion:'طبق', grams:250, kcal:300, p:8, c:22, f:20, tag:'eg' },
  { id:'shakshuka', ar:'شكشوكة', en:'Shakshuka', aliases:['شكشوكه','بيض بالطماطم'], portion:'طبق', grams:250, kcal:220, p:12, c:12, f:14, tag:'eg' },
  { id:'eggs', ar:'بيض مقلي', en:'Fried eggs', aliases:['بيض','بيضه مقليه'], portion:'بيضتين', grams:100, kcal:200, p:14, c:1, f:15, tag:'eg' },
  { id:'whitecheese', ar:'جبنة بيضاء', en:'White cheese', aliases:['جبنه بيضا','جبنة قريش'], portion:'١٠٠ جرام', grams:100, kcal:260, p:14, c:3, f:21, tag:'eg' },
  { id:'baladi', ar:'عيش بلدي', en:'Baladi bread', aliases:['عيش','خبز بلدي'], portion:'رغيف', grams:90, kcal:230, p:8, c:46, f:1, tag:'eg' },
  { id:'fino', ar:'عيش فينو', en:'Fino bread', aliases:['فينو','عيش ابيض'], portion:'رغيف', grams:100, kcal:270, p:9, c:52, f:2, tag:'eg' },
  { id:'feteer', ar:'فطير مشلتت', en:'Feteer meshaltet', aliases:['فطير','فطيره'], portion:'قطعة', grams:150, kcal:500, p:10, c:55, f:27, tag:'eg' },
  { id:'basbousa', ar:'بسبوسة', en:'Basbousa', aliases:['بسبوسه'], portion:'قطعة', grams:80, kcal:300, p:5, c:40, f:14, tag:'eg' },
  { id:'kunafa', ar:'كنافة', en:'Kunafa', aliases:['كنافه','كنافة بالمكسرات'], portion:'طبق', grams:150, kcal:480, p:8, c:60, f:22, tag:'eg' },
  { id:'omali', ar:'أم علي', en:'Om Ali', aliases:['ام علي'], portion:'طبق', grams:200, kcal:450, p:9, c:50, f:24, tag:'eg' },
  { id:'rozbelaban', ar:'رز بلبن', en:'Rice pudding', aliases:['رز بلبن','أرز باللبن'], portion:'طبق', grams:200, kcal:280, p:8, c:45, f:8, tag:'eg' },
  { id:'kebda', ar:'كبدة إسكندراني', en:'Alexandrian liver', aliases:['كبده','كبدة'], portion:'طبق', grams:200, kcal:380, p:28, c:8, f:26, tag:'eg' },
  { id:'sogo2', ar:'سجق', en:'Sausage', aliases:['سجق اسكندراني'], portion:'طبق', grams:150, kcal:420, p:20, c:6, f:36, tag:'eg' },
  { id:'hawawshi', ar:'حواوشي', en:'Hawawshi', aliases:['حواوشى'], portion:'رغيف', grams:200, kcal:520, p:24, c:45, f:26, tag:'eg' },
  { id:'kofta', ar:'كفتة مشوية', en:'Grilled kofta', aliases:['كفته','كفتة'], portion:'٣ أسياخ', grams:150, kcal:380, p:28, c:4, f:28, tag:'eg' },
  { id:'kebab', ar:'كباب', en:'Kebab', aliases:['كباب مشوي'], portion:'سيخين', grams:150, kcal:400, p:30, c:3, f:30, tag:'eg' },
  { id:'chicken', ar:'فراخ مشوية', en:'Grilled chicken', aliases:['فراخ','دجاج مشوي'], portion:'نصف فرخة', grams:250, kcal:420, p:45, c:0, f:25, tag:'eg' },
  { id:'bolti', ar:'سمك بلطي مشوي', en:'Grilled tilapia', aliases:['سمك','بلطي'], portion:'حبة', grams:250, kcal:290, p:40, c:0, f:13, tag:'eg' },
  { id:'ringa', ar:'رنجة', en:'Herring', aliases:['رنجه','سمك مملح'], portion:'١٥٠ جرام', grams:150, kcal:430, p:32, c:0, f:33, tag:'eg' },
  { id:'lentilsoup', ar:'شوربة عدس', en:'Lentil soup', aliases:['شوربه عدس','عدس'], portion:'طبق', grams:300, kcal:230, p:12, c:36, f:4, tag:'eg' },
  { id:'lesan', ar:'شوربة لسان عصفور', en:'Orzo soup', aliases:['لسان عصفور'], portion:'طبق', grams:300, kcal:180, p:6, c:28, f:5, tag:'eg' },
  { id:'tagin', ar:'طاجن بطاطس باللحمة', en:'Potato and beef tagine', aliases:['طاجن','طاجن بطاطس'], portion:'طبق', grams:350, kcal:520, p:24, c:45, f:28, tag:'eg' },
  { id:'batatis', ar:'صينية بطاطس بالفراخ', en:'Chicken and potato tray', aliases:['صينية بطاطس','بطاطس بالفراخ'], portion:'طبق', grams:350, kcal:480, p:30, c:40, f:22, tag:'eg' },
  { id:'bamia', ar:'بامية باللحمة', en:'Okra with beef', aliases:['باميه','بامية'], portion:'طبق', grams:300, kcal:340, p:22, c:20, f:20, tag:'eg' },
  { id:'fasolia', ar:'فاصوليا بيضاء', en:'White bean stew', aliases:['فاصوليا','فصوليا'], portion:'طبق', grams:250, kcal:250, p:12, c:32, f:7, tag:'eg' },
  { id:'kousa', ar:'كوسة بالبشاميل', en:'Zucchini bechamel', aliases:['كوسه بالبشاميل'], portion:'طبق', grams:300, kcal:380, p:14, c:30, f:22, tag:'eg' },
  { id:'friedeggplant', ar:'باذنجان مقلي', en:'Fried eggplant', aliases:['باذنجان','بتنجان'], portion:'طبق', grams:150, kcal:300, p:4, c:15, f:25, tag:'eg' },
  { id:'fries', ar:'بطاطس مقلية', en:'French fries', aliases:['بطاطس','شيبسي'], portion:'طبق', grams:150, kcal:450, p:5, c:55, f:22, tag:'eg' },
  { id:'salad', ar:'سلطة خضراء', en:'Green salad', aliases:['سلطه','سلطة'], portion:'طبق', grams:200, kcal:70, p:2, c:8, f:3, tag:'eg' },
  { id:'tahina', ar:'طحينة', en:'Tahini', aliases:['طحينه'], portion:'٢ ملعقة', grams:30, kcal:180, p:5, c:6, f:15, tag:'eg' },
  { id:'babaghanoush', ar:'بابا غنوج', en:'Baba ghanoush', aliases:['بابا غنوج','بابا غنوج بالطحينة'], portion:'طبق', grams:150, kcal:190, p:4, c:12, f:14, tag:'eg' },
  { id:'hummus', ar:'حمص بالطحينة', en:'Hummus', aliases:['حمص','حمص بالطحينه'], portion:'طبق', grams:150, kcal:250, p:9, c:20, f:15, tag:'eg' },

  // ===== خليجي وشامي =====
  { id:'kabsa-meat', ar:'كبسة لحم', en:'Lamb kabsa', aliases:['كبسه لحم','كبسة'], portion:'طبق', grams:400, kcal:700, p:38, c:75, f:27, tag:'gulf' },
  { id:'kabsa-chicken', ar:'كبسة فراخ', en:'Chicken kabsa', aliases:['كبسه فراخ','كبسة دجاج'], portion:'طبق', grams:400, kcal:650, p:35, c:78, f:20, tag:'gulf' },
  { id:'mansaf', ar:'منسف', en:'Mansaf', aliases:['منسف اردني'], portion:'طبق', grams:400, kcal:780, p:42, c:65, f:38, tag:'gulf' },
  { id:'maqluba', ar:'مقلوبة', en:'Maqluba', aliases:['مقلوبه'], portion:'طبق', grams:400, kcal:620, p:30, c:70, f:24, tag:'gulf' },
  { id:'marqooq', ar:'مرقوق', en:'Marqooq', aliases:['مرقوق لحم'], portion:'طبق', grams:350, kcal:560, p:28, c:55, f:24, tag:'gulf' },
  { id:'harees', ar:'هريس', en:'Harees', aliases:['هريس لحم'], portion:'طبق', grams:350, kcal:520, p:30, c:55, f:18, tag:'gulf' },
  { id:'jareesh', ar:'جريش', en:'Jareesh', aliases:['جريش قمح'], portion:'طبق', grams:300, kcal:380, p:12, c:55, f:12, tag:'gulf' },
  { id:'saleeg', ar:'سليق', en:'Saleeg', aliases:['سليق دجاج'], portion:'طبق', grams:350, kcal:540, p:32, c:55, f:22, tag:'gulf' },
  { id:'thareed', ar:'ثريد', en:'Thareed', aliases:['ثريد لحم'], portion:'طبق', grams:350, kcal:480, p:26, c:45, f:22, tag:'gulf' },
  { id:'madbi', ar:'مظبي دجاج', en:'Madbi chicken', aliases:['مظبي','مضبي'], portion:'طبق', grams:350, kcal:560, p:42, c:30, f:30, tag:'gulf' },
  { id:'shawarma-chicken', ar:'شاورما فراخ', en:'Chicken shawarma', aliases:['شاورما دجاج','شاورما'], portion:'ساندوتش', grams:250, kcal:480, p:28, c:40, f:22, tag:'gulf' },
  { id:'shawarma-meat', ar:'شاورما لحم', en:'Meat shawarma', aliases:['شاورما لحمة'], portion:'ساندوتش', grams:250, kcal:520, p:26, c:40, f:28, tag:'gulf' },
  { id:'fatteh', ar:'فتة حمص', en:'Hummus fatteh', aliases:['فتة حمص','فتة الحمص'], portion:'طبق', grams:300, kcal:480, p:16, c:50, f:24, tag:'gulf' },
  { id:'kunafa-nablus', ar:'كنافة نابلسية', en:'Nabulsi kunafa', aliases:['كنافه نابلسيه'], portion:'قطعة', grams:120, kcal:420, p:7, c:50, f:21, tag:'gulf' },
  { id:'luqaimat', ar:'لقيمات', en:'Luqaimat', aliases:['لقمه','لقيمات بالعسل'], portion:'٥ حبات', grams:80, kcal:260, p:3, c:38, f:11, tag:'gulf' },
  { id:'masoub', ar:'معصوب', en:'Masoub', aliases:['معصوب بالموز'], portion:'طبق', grams:250, kcal:480, p:8, c:60, f:22, tag:'gulf' },
  { id:'karak', ar:'شاي كرك', en:'Karak tea', aliases:['كرك','شاي بالحليب'], portion:'كوب', grams:200, kcal:120, p:3, c:18, f:4, tag:'gulf' },
  { id:'qahwa', ar:'قهوة عربية', en:'Arabic coffee', aliases:['قهوه عربيه','قهوة'], portion:'فنجان', grams:60, kcal:5, p:0, c:1, f:0, tag:'gulf' },

  // ===== عام =====
  { id:'pizza', ar:'بيتزا', en:'Pizza slice', aliases:['بيتزا بالجبنة'], portion:'قطعة', grams:120, kcal:280, p:12, c:33, f:11, tag:'global' },
  { id:'burger', ar:'برجر', en:'Burger', aliases:['همبرجر','برجر لحم'], portion:'ساندوتش', grams:220, kcal:550, p:25, c:40, f:30, tag:'global' },
  { id:'sushi', ar:'سوشي', en:'Sushi', aliases:['سوشى'], portion:'٨ قطع', grams:200, kcal:350, p:14, c:60, f:5, tag:'global' },
  { id:'caesar', ar:'سلطة سيزر', en:'Caesar salad', aliases:['سيزر'], portion:'طبق', grams:250, kcal:400, p:18, c:15, f:30, tag:'global' },
  { id:'oats', ar:'شوفان بالحليب', en:'Oatmeal with milk', aliases:['شوفان','اوتس'], portion:'طبق', grams:250, kcal:250, p:10, c:38, f:7, tag:'global' },
  { id:'yogurt', ar:'زبادي', en:'Yogurt', aliases:['يوغرت','زبادي طبيعي'], portion:'علبة', grams:170, kcal:100, p:6, c:12, f:3, tag:'global' },
  { id:'apple', ar:'تفاحة', en:'Apple', aliases:['تفاح'], portion:'حبة', grams:180, kcal:95, p:0, c:25, f:0, tag:'global' },
  { id:'banana', ar:'موزة', en:'Banana', aliases:['موز'], portion:'حبة', grams:120, kcal:105, p:1, c:27, f:0, tag:'global' },
  { id:'soda', ar:'مشروب غازي', en:'Soda', aliases:['بيبسي','كولا','كوكاكولا'], portion:'علبة', grams:330, kcal:140, p:0, c:35, f:0, tag:'global' },
  { id:'nescafe', ar:'نسكافيه بالحليب', en:'Instant coffee with milk', aliases:['نسكافيه','قهوة بالحليب'], portion:'كوب', grams:200, kcal:90, p:4, c:12, f:3, tag:'global' },
  { id:'cereal', ar:'كورن فليكس بالحليب', en:'Cereal with milk', aliases:['كورن فليكس','حبوب'], portion:'طبق', grams:250, kcal:280, p:8, c:50, f:7, tag:'global' },
  { id:'toast', ar:'توست بالجبنة', en:'Cheese toast', aliases:['توست','ساندوتش جبنة'], portion:'ساندوتش', grams:110, kcal:260, p:12, c:28, f:11, tag:'global' }
];

function normalize(s) {
  return String(s || '')
    .replace(/[\u064B-\u0652\u0670\u0640]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ؤ/g, 'و')
    .replace(/ئ/g, 'ي')
    .replace(/ة/g, 'ه')
    .toLowerCase()
    .trim();
}

function search(q, limit = 12) {
  const n = normalize(q);
  if (!n) return [];
  const scored = [];
  for (const f of FOODS) {
    const names = [f.ar, f.en, ...(f.aliases || [])].map(normalize);
    let best = 0;
    for (const name of names) {
      if (name === n) best = Math.max(best, 100);
      else if (name.startsWith(n)) best = Math.max(best, 80);
      else if (name.includes(n)) best = Math.max(best, 60);
      else if (n.includes(name)) best = Math.max(best, 40);
    }
    if (best) scored.push({ f, best });
  }
  scored.sort((a, b) => b.best - a.best);
  return scored.slice(0, limit).map(s => s.f);
}

function byId(id) { return FOODS.find(f => f.id === id) || null; }

module.exports = { FOODS, search, byId, normalize };
