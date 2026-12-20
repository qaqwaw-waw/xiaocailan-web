(function () {
  "use strict";

  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };

  /* ------------------------------------------------------------------ *
   *  日子、饭点
   * ------------------------------------------------------------------ */
  var MEALS = {
    breakfast: { label: "早餐", short: "早餐", title: "早上吃点什么？", kicker: "MORNING POT", timeHint: "05:00–10:30" },
    lunch: { label: "午餐", short: "午餐", title: "中午吃点什么？", kicker: "LUNCH POT", timeHint: "10:30–14:30" },
    tea: { label: "下午茶", short: "下午茶", title: "下午茶吃点什么？", kicker: "TEA-TIME POT", timeHint: "14:30–17:00" },
    dinner: { label: "晚餐", short: "晚餐", title: "今晚吃点什么？", kicker: "TONIGHT'S POT", timeHint: "17:00–21:30" },
    late: { label: "夜宵", short: "夜宵", title: "夜里吃点什么？", kicker: "LATE-NIGHT POT", timeHint: "21:30–05:00" }
  };
  var MEAL_ORDER = ["breakfast", "lunch", "tea", "dinner", "late"];

  var STARTER_DISHES = [
    { name: "番茄炒蛋", slots: ["lunch", "dinner"] },
    { name: "青椒土豆丝", slots: ["lunch", "dinner"] },
    { name: "红烧排骨", slots: ["lunch", "dinner"] },
    { name: "可乐鸡翅", slots: ["lunch", "dinner"] },
    { name: "牛肉面", slots: ["breakfast", "lunch", "late"] },
    { name: "猪肉白菜饺子", slots: ["breakfast", "lunch", "dinner"] },
    { name: "皮蛋瘦肉粥", slots: ["breakfast", "late"] },
    { name: "葱油拌面", slots: ["breakfast", "lunch"] },
    { name: "蛋炒饭", slots: ["breakfast", "lunch", "dinner", "late"] },
    { name: "酸辣土豆丝", slots: ["lunch", "dinner"] },
    { name: "清蒸鲈鱼", slots: ["lunch", "dinner"] },
    { name: "番茄牛腩", slots: ["lunch", "dinner"] }
  ];

  /* ------------------------------------------------------------------ *
   *  大菜本：常吃菜单之外的新菜
   *  每行：[ 菜名, "适合哪几顿", "主要食材（空格分隔）", 地域/风格, "需要额外标注的忌口（空格分隔）" ]
   * ------------------------------------------------------------------ */
  var DISH_LIB_RAW = [
    ["豆浆油条", "breakfast", "黄豆 油条", "家常", "gluten"],
    ["小笼包", "breakfast lunch", "面粉 猪肉", "江浙", "gluten pork"],
    ["鲜肉包", "breakfast", "面粉 猪肉", "家常", "gluten pork"],
    ["小米粥", "breakfast late", "小米", "家常", ""],
    ["皮蛋瘦肉粥", "breakfast late", "大米 皮蛋 瘦肉", "粤港", "egg pork"],
    ["煎饼果子", "breakfast", "面粉 鸡蛋 油条", "京津", "gluten egg"],
    ["肠粉", "breakfast late", "米浆 鸡蛋", "粤港", "egg"],
    ["豆腐脑", "breakfast", "黄豆", "家常", ""],
    ["胡辣汤", "breakfast", "牛肉 粉条 面粉 胡椒", "中原", "beef gluten spicy"],
    ["生煎包", "breakfast lunch", "面粉 猪肉", "江浙", "gluten pork"],
    ["鸡蛋灌饼", "breakfast", "面粉 鸡蛋", "家常", "gluten egg"],
    ["小馄饨", "breakfast late", "面粉 猪肉", "江浙", "gluten pork"],
    ["三鲜豆皮", "breakfast", "糯米 鸡蛋 猪肉 香菇", "湘鄂", "egg pork"],
    ["葱油饼", "breakfast tea", "面粉 葱", "家常", "gluten scallion"],
    ["南瓜粥", "breakfast", "南瓜 大米", "家常", ""],
    ["牛奶燕麦粥", "breakfast", "燕麦 牛奶", "家常", "dairy"],
    ["贝果三明治", "breakfast tea", "面包 火腿 芝士 生菜", "西式", "gluten dairy pork"],
    ["可颂", "breakfast tea", "面粉 黄油 牛奶", "西式", "gluten dairy"],
    ["火腿鸡蛋三明治", "breakfast tea", "吐司 火腿 鸡蛋 生菜", "西式", "gluten egg pork"],
    ["燕麦拿铁", "breakfast tea", "燕麦 咖啡 牛奶", "西式", "dairy"],

    ["提拉米苏", "tea", "马斯卡彭 手指饼 咖啡 可可", "西式", "dairy egg gluten"],
    ["巴斯克芝士蛋糕", "tea", "芝士 鸡蛋 淡奶油", "西式", "dairy egg"],
    ["蛋挞", "tea", "蛋挞皮 鸡蛋 牛奶 奶油", "粤港", "gluten dairy egg"],
    ["司康饼", "breakfast tea", "面粉 黄油 牛奶", "西式", "gluten dairy"],
    ["芒果班戟", "tea", "芒果 面粉 鸡蛋 牛奶 奶油", "粤港", "gluten egg dairy"],
    ["杨枝甘露", "tea", "芒果 西柚 椰浆 西米", "粤港", ""],
    ["红豆双皮奶", "tea", "牛奶 鸡蛋 红豆", "粤港", "dairy egg"],
    ["焦糖布丁", "tea", "鸡蛋 牛奶 奶油", "西式", "dairy egg"],
    ["抹茶拿铁", "tea", "抹茶 牛奶", "日式", "dairy"],
    ["珍珠奶茶", "tea", "红茶 牛奶 珍珠", "闽台", "dairy"],
    ["桂花糕", "tea", "糯米粉 桂花 糖", "江浙", ""],
    ["绿豆糕", "tea", "绿豆 糖", "家常", ""],
    ["驴打滚", "tea", "糯米 红豆 黄豆粉", "京津", ""],
    ["荷花酥", "tea", "面粉 油酥 红豆沙", "江浙", "gluten"],
    ["姜撞奶", "tea", "牛奶 姜汁", "粤港", "dairy"],
    ["糖葫芦", "tea late", "山楂 冰糖", "京津", ""],
    ["鸡蛋仔", "tea", "鸡蛋 面粉 牛奶 糖", "粤港", "gluten dairy egg"],
    ["蛋卷", "tea", "鸡蛋 面粉 黄油", "家常", "gluten dairy egg"],
    ["铜锣烧", "tea", "面粉 鸡蛋 红豆 蜂蜜", "日式", "gluten egg"],
    ["曲奇饼干", "tea", "黄油 面粉 糖", "西式", "gluten dairy"],
    ["肉松小贝", "tea", "蛋糕 肉松 沙拉酱", "家常", "gluten dairy egg pork"],
    ["蛋黄酥", "tea", "面粉 黄油 咸蛋黄 红豆沙", "家常", "gluten dairy egg"],
    ["糯米糍", "tea", "糯米 芒果 椰蓉", "粤港", ""],
    ["雪媚娘", "tea", "糯米 淡奶油 芒果", "家常", "dairy"],
    ["华夫饼", "tea breakfast", "面粉 鸡蛋 牛奶 黄油", "西式", "gluten dairy egg"],
    ["泡芙", "tea", "面粉 黄油 鸡蛋 奶油", "西式", "gluten dairy egg"],
    ["水果捞", "tea", "芒果 西瓜 酸奶", "家常", "dairy"],
    ["肉桂卷", "tea breakfast", "面粉 黄油 肉桂 糖", "西式", "gluten dairy"],
    ["抹茶大福", "tea", "糯米 抹茶 淡奶油 红豆", "日式", "dairy"],

    ["番茄炒蛋", "lunch dinner", "番茄 鸡蛋", "家常", "egg"],
    ["青椒土豆丝", "lunch dinner", "青椒 土豆", "家常", ""],
    ["红烧肉", "lunch dinner", "五花肉 冰糖", "江浙", "pork"],
    ["糖醋排骨", "lunch dinner", "排骨 糖 醋", "江浙", "pork"],
    ["鱼香肉丝", "lunch dinner", "猪肉 木耳 胡萝卜 青椒", "川渝", "pork spicy"],
    ["宫保鸡丁", "lunch dinner", "鸡胸肉 花生 黄瓜", "川渝", "spicy nuts"],
    ["麻婆豆腐", "lunch dinner", "豆腐 牛肉末 豆瓣酱 花椒", "川渝", "beef spicy"],
    ["回锅肉", "lunch dinner", "五花肉 青蒜 豆瓣酱", "川渝", "pork spicy"],
    ["水煮牛肉", "lunch dinner", "牛肉 豆芽 干辣椒", "川渝", "beef spicy"],
    ["水煮鱼", "lunch dinner", "鱼片 豆芽 干辣椒", "川渝", "seafood spicy"],
    ["毛血旺", "lunch dinner late", "鸭血 毛肚 午餐肉 豆芽 辣椒", "川渝", "organ spicy pork"],
    ["酸菜鱼", "lunch dinner", "鱼片 酸菜", "川渝", "seafood"],
    ["辣子鸡", "lunch dinner", "鸡腿肉 干辣椒 花椒", "川渝", "spicy"],
    ["重庆小面", "breakfast lunch", "面条 豌豆 杂酱 辣椒油", "川渝", "gluten spicy pork"],
    ["担担面", "lunch dinner", "面条 猪肉末 芝麻酱", "川渝", "gluten pork nuts spicy"],
    ["串串香", "dinner late", "牛肉 蔬菜 辣椒", "川渝", "beef spicy"],
    ["夫妻肺片", "lunch dinner", "牛肉 牛肚 辣椒油 花生", "川渝", "beef organ spicy nuts"],
    ["酸辣粉", "lunch dinner late", "红薯粉 花生 香菜 辣椒", "川渝", "spicy nuts cilantro"],
    ["麻辣烫", "lunch dinner late", "蔬菜 肉丸 宽粉 辣椒", "家常", "spicy"],
    ["麻酱凉面", "lunch", "面条 黄瓜 芝麻酱", "京津", "gluten nuts"],
    ["炸酱面", "lunch dinner", "面条 猪肉 黄瓜 豆芽", "京津", "gluten pork"],
    ["驴肉火烧", "lunch dinner", "面饼 驴肉", "京津", "gluten"],
    ["北京烤鸭", "lunch dinner", "鸭肉 葱 黄瓜 面饼", "京津", "gluten scallion"],
    ["白切鸡", "lunch dinner", "鸡肉 姜 葱", "粤港", "scallion"],
    ["蜜汁叉烧", "lunch dinner", "猪梅花肉 蜂蜜", "粤港", "pork"],
    ["烧鹅", "lunch dinner", "鹅肉", "粤港", ""],
    ["虾饺", "breakfast tea", "虾仁 澄面", "粤港", "seafood gluten"],
    ["干炒牛河", "lunch dinner late", "河粉 牛肉 豆芽 葱", "粤港", "beef scallion"],
    ["煲仔饭", "lunch dinner", "大米 腊肠 青菜", "粤港", "pork"],
    ["云吞面", "breakfast lunch", "面条 云吞 虾仁 猪肉", "粤港", "seafood gluten pork"],
    ["清蒸鲈鱼", "lunch dinner", "鲈鱼 姜 葱", "粤港", "seafood scallion"],
    ["豉汁蒸排骨", "lunch dinner", "排骨 豆豉 蒜", "粤港", "pork garlic"],
    ["菠萝包", "breakfast tea", "面粉 黄油 牛奶", "粤港", "gluten dairy"],
    ["叉烧包", "breakfast tea", "面粉 叉烧 猪肉", "粤港", "gluten pork"],
    ["滑蛋虾仁", "lunch dinner", "虾仁 鸡蛋", "粤港", "seafood egg"],
    ["广式烧肉", "lunch dinner", "五花肉", "粤港", "pork"],
    ["东坡肉", "lunch dinner", "五花肉 冰糖", "江浙", "pork"],
    ["西湖醋鱼", "lunch dinner", "草鱼 醋 姜", "江浙", "seafood"],
    ["龙井虾仁", "lunch dinner", "虾仁 龙井茶", "江浙", "seafood"],
    ["腌笃鲜", "lunch dinner", "春笋 咸肉 鲜肉 百叶", "江浙", "pork"],
    ["蟹粉豆腐", "lunch dinner", "蟹粉 豆腐", "江浙", "seafood"],
    ["红烧狮子头", "lunch dinner", "猪肉 马蹄", "江浙", "pork"],
    ["葱油拌面", "breakfast lunch", "面条 葱 酱油", "江浙", "gluten scallion"],
    ["阳春面", "breakfast lunch", "面条 葱", "江浙", "gluten scallion"],
    ["荠菜鲜肉馄饨", "breakfast lunch", "面粉 猪肉 荠菜", "江浙", "gluten pork"],
    ["蒜蓉粉丝蒸虾", "lunch dinner", "虾 蒜 粉丝", "粤港", "seafood garlic"],
    ["剁椒鱼头", "lunch dinner", "鱼头 剁椒", "湘鄂", "seafood spicy"],
    ["辣椒炒肉", "lunch dinner", "猪肉 青椒 辣椒", "湘鄂", "pork spicy"],
    ["臭豆腐", "lunch dinner late", "豆腐 辣椒油", "湘鄂", "spicy"],
    ["口味虾", "dinner late", "小龙虾 辣椒 紫苏", "湘鄂", "seafood spicy"],
    ["热干面", "breakfast lunch", "面条 芝麻酱 咸菜", "湘鄂", "gluten nuts"],
    ["排骨藕汤", "lunch dinner", "排骨 莲藕", "湘鄂", "pork"],
    ["兰州牛肉面", "breakfast lunch late", "面条 牛肉 萝卜 香菜 辣椒油", "西北", "gluten beef cilantro spicy"],
    ["羊肉泡馍", "lunch dinner", "馍 羊肉 粉丝 香菜", "西北", "gluten lamb cilantro"],
    ["肉夹馍", "breakfast lunch dinner", "馍 猪肉", "西北", "gluten pork"],
    ["大盘鸡", "lunch dinner", "鸡肉 土豆 辣椒", "西北", "spicy"],
    ["手抓羊肉", "lunch dinner", "羊肉", "西北", "lamb"],
    ["凉皮", "lunch dinner", "凉皮 面筋 黄瓜 辣椒油", "西北", "gluten spicy"],
    ["烤羊肉串", "dinner late", "羊肉 辣椒 孜然", "西北", "lamb spicy"],
    ["臊子面", "breakfast lunch", "面条 猪肉 豆腐 辣椒", "西北", "gluten pork spicy"],
    ["锅包肉", "lunch dinner", "猪里脊 面粉 糖 醋", "东北", "gluten pork"],
    ["地三鲜", "lunch dinner", "茄子 土豆 青椒", "东北", ""],
    ["小鸡炖蘑菇", "lunch dinner", "鸡肉 蘑菇 粉条", "东北", ""],
    ["猪肉炖粉条", "lunch dinner", "五花肉 粉条 酸菜", "东北", "pork"],
    ["猪肉白菜饺子", "breakfast lunch dinner", "面粉 猪肉 白菜", "东北", "gluten pork"],
    ["溜肉段", "lunch dinner", "猪肉 面粉", "东北", "gluten pork"],
    ["过桥米线", "breakfast lunch", "米线 鸡肉 鹌鹑蛋 豆芽", "云贵", "egg"],
    ["汽锅鸡", "lunch dinner", "鸡肉 姜", "云贵", ""],
    ["酸汤鱼", "lunch dinner", "鱼 番茄 酸汤", "云贵", "seafood"],
    ["菠萝饭", "lunch dinner tea", "糯米 菠萝", "云贵", ""],
    ["四喜丸子", "lunch dinner", "猪肉 荸荠", "鲁味", "pork"],
    ["葱烧海参", "lunch dinner", "海参 葱", "鲁味", "seafood scallion"],
    ["糖醋里脊", "lunch dinner", "猪里脊 面粉 糖 醋", "家常", "gluten pork"],
    ["木须肉", "lunch dinner", "猪肉 鸡蛋 木耳 黄瓜", "家常", "pork egg"],
    ["地锅鸡", "lunch dinner", "鸡肉 面粉 辣椒", "家常", "gluten spicy"],
    ["日式咖喱饭", "lunch dinner", "米饭 鸡肉 土豆 胡萝卜 洋葱 咖喱", "日式", "gluten"],
    ["寿司", "lunch dinner", "米饭 三文鱼 海苔", "日式", "seafood"],
    ["照烧鸡腿饭", "lunch dinner", "米饭 鸡腿肉 酱油 蜂蜜", "日式", "gluten"],
    ["鳗鱼饭", "lunch dinner", "米饭 鳗鱼", "日式", "seafood"],
    ["辣炒年糕", "lunch dinner late", "年糕 鱼饼 辣椒酱", "韩式", "seafood spicy"],
    ["韩式泡菜炒饭", "lunch dinner late", "米饭 泡菜 鸡蛋 火腿", "韩式", "egg pork spicy"],
    ["冬阴功汤", "lunch dinner", "虾 香茅 椰浆 蘑菇", "东南亚", "seafood spicy"],
    ["越南牛肉粉", "breakfast lunch", "河粉 牛肉 豆芽", "东南亚", "beef"],
    ["越南春卷", "lunch dinner", "米纸 虾 米粉 生菜", "东南亚", "seafood"],
    ["凯撒沙拉", "lunch dinner", "生菜 鸡胸肉 面包丁 芝士", "西式", "gluten dairy"],
    ["意式肉酱面", "lunch dinner", "意面 牛肉末 番茄", "西式", "gluten beef"],
    ["玛格丽特披萨", "lunch dinner late", "面饼 芝士 番茄", "西式", "gluten dairy"],
    ["芝士牛肉汉堡", "lunch dinner late", "面包 牛肉饼 芝士 生菜", "西式", "gluten dairy beef"],
    ["奶油蘑菇意面", "lunch dinner", "意面 蘑菇 奶油", "西式", "gluten dairy"],
    ["香煎牛排", "lunch dinner", "牛排 土豆 西兰花", "西式", "beef"],
    ["鸡胸肉沙拉", "lunch dinner", "鸡胸肉 生菜 牛油果 小番茄", "西式", ""],
    ["炸鸡", "dinner late", "鸡肉 面粉", "韩式", "gluten"],
    ["泡面加蛋", "late", "方便面 鸡蛋", "家常", "gluten egg"],
    ["关东煮", "late dinner", "萝卜 鱼豆腐 魔芋 鸡蛋", "日式", "seafood egg"],
    ["螺蛳粉", "lunch dinner late", "米粉 酸笋 花生 腐竹", "广西", "nuts spicy seafood"],
    ["上海青炒香菇", "lunch dinner", "上海青 香菇", "家常", ""],
    ["凉拌黄瓜", "lunch dinner", "黄瓜 蒜 醋", "家常", "garlic"],
    ["蒜蓉西兰花", "lunch dinner", "西兰花 蒜", "家常", "garlic"],
    ["紫菜蛋花汤", "lunch dinner", "紫菜 鸡蛋", "家常", "egg"],
    ["冬瓜排骨汤", "lunch dinner", "冬瓜 排骨", "家常", "pork"]
  ];

  var DISH_LIB = DISH_LIB_RAW.map(function (row, idx) {
    return {
      n: row[0],
      s: row[1] ? row[1].split(/\s+/).filter(Boolean) : [],
      i: row[2] ? row[2].split(/\s+/).filter(Boolean) : [],
      r: row[3] || "家常",
      x: row[4] ? row[4].split(/\s+/).filter(Boolean) : [],
      idx: idx
    };
  });
  var DISH_LIB_BY_NAME = {};
  DISH_LIB.forEach(function (e) { DISH_LIB_BY_NAME[e.n] = e; });

  // 冰箱里的食材名 → 菜谱里用的食材名（同一类食材归到一个「料仓」名字）
  var PANTRY_GROUPS = [
    ["番茄", ["番茄", "西红柿"]],
    ["土豆", ["土豆", "马铃薯", "洋芋"]],
    ["红薯", ["红薯", "地瓜", "番薯"]],
    ["香菜", ["香菜", "芫荽"]],
    ["鸡蛋", ["鸡蛋", "蛋", "土鸡蛋", "鲜鸡蛋"]],
    ["鸭蛋", ["鸭蛋", "咸蛋", "咸鸭蛋", "咸蛋黄"]],
    ["皮蛋", ["皮蛋", "松花蛋"]],
    ["鸡肉", ["鸡肉", "鸡胸肉", "鸡胸", "鸡腿肉", "鸡腿", "鸡翅", "鸡翅根", "鸡翅中", "鸡丁", "鸡块", "整鸡", "鸡柳", "鸡排"]],
    ["牛肉", ["牛肉", "牛腩", "肥牛", "牛里脊", "牛腱子", "牛腱", "牛肉片", "牛肉末", "牛肉馅", "牛排", "牛柳", "黄牛肉", "牛肋条"]],
    ["猪肉", ["猪肉", "五花肉", "猪里脊", "里脊肉", "猪瘦肉", "瘦肉", "猪肉末", "猪肉馅", "肉末", "肉馅", "梅花肉", "猪梅花肉", "前腿肉", "后腿肉", "猪腿肉", "肉丝", "肉片", "肉丁", "猪绞肉"]],
    ["排骨", ["排骨", "猪排骨", "肋排"]],
    ["虾", ["虾", "虾仁", "大虾", "基围虾", "河虾", "明虾", "鲜虾", "小龙虾", "虾滑"]],
    ["鱼", ["鱼", "鱼片", "鲈鱼", "草鱼", "鲫鱼", "鲤鱼", "带鱼", "黄鱼", "三文鱼", "鳕鱼", "鱼头", "鱼柳", "巴沙鱼", "鳗鱼", "桂鱼"]],
    ["青菜", ["青菜", "上海青", "小青菜", "油菜", "菜心"]],
    ["白菜", ["白菜", "大白菜", "娃娃菜"]],
    ["蘑菇", ["蘑菇", "香菇", "口蘑", "平菇", "金针菇", "杏鲍菇", "菌菇", "鲜香菇"]],
    ["牛奶", ["牛奶", "纯牛奶", "鲜奶", "鲜牛奶", "全脂牛奶"]],
    ["酸奶", ["酸奶"]],
    ["奶油", ["奶油", "淡奶油", "稀奶油", "动物奶油"]],
    ["芝士", ["芝士", "奶酪", "奶油奶酪", "马斯卡彭", "马苏里拉", "起司"]],
    ["面条", ["面条", "面", "挂面", "鲜面条", "拉面", "手擀面", "宽面", "细面"]],
    ["米饭", ["米饭", "米", "大米", "剩米饭"]],
    ["面粉", ["面粉", "中筋面粉", "低筋面粉", "高筋面粉"]],
    ["豆腐", ["豆腐", "嫩豆腐", "老豆腐", "内酯豆腐", "北豆腐", "南豆腐"]],
    ["豆芽", ["豆芽", "绿豆芽", "黄豆芽"]],
    ["葱", ["葱", "小葱", "香葱", "大葱"]],
    ["洋葱", ["洋葱", "紫洋葱", "白洋葱"]],
    ["蒜", ["蒜", "大蒜", "蒜瓣", "蒜末", "蒜头"]],
    ["姜", ["姜", "生姜", "老姜", "嫩姜"]],
    ["黄瓜", ["黄瓜", "青瓜"]],
    ["胡萝卜", ["胡萝卜", "红萝卜"]],
    ["茄子", ["茄子", "长茄子", "紫茄子"]],
    ["生菜", ["生菜", "罗马生菜", "球生菜"]],
    ["花生", ["花生", "花生米", "花生仁"]],
    ["木耳", ["木耳", "黑木耳", "干木耳"]],
    ["芒果", ["芒果", "小台芒"]],
    ["红豆", ["红豆", "蜜红豆", "红豆沙"]],
    ["紫菜", ["紫菜", "海苔"]],
    ["米线", ["米线", "米粉"]],
    ["河粉", ["河粉", "沙河粉", "宽河粉"]],
    ["火腿", ["火腿", "火腿片", "培根", "午餐肉", "火腿丁"]],
    ["腊肠", ["腊肠", "香肠", "广式腊肠"]],
    ["酸菜", ["酸菜", "酸白菜"]],
    ["泡菜", ["泡菜", "辣白菜"]],
    ["青椒", ["青椒", "柿子椒", "甜椒", "青柿子椒"]],
    ["肉松", ["肉松", "猪肉松", "鸡肉松"]],
    /* ---- 网页版补充：小菜蓝里更常备的食材，也方便匹配菜谱里的写法 ---- */
    ["羊肉", ["羊肉", "羊排", "羊腿肉", "羊腿", "羊腩", "羊杂", "羊蝎子"]],
    ["鸭肉", ["鸭肉", "鸭腿", "鸭胸", "烤鸭", "老鸭"]],
    ["鹌鹑蛋", ["鹌鹑蛋", "鸟蛋"]],
    ["糯米", ["糯米", "江米", "糯米粉", "水磨糯米粉"]],
    ["小米", ["小米", "黄小米"]],
    ["燕麦", ["燕麦", "燕麦片", "即食燕麦"]],
    ["面包", ["面包", "吐司", "全麦面包", "吐司片", "面包片", "面包丁", "餐包"]],
    ["年糕", ["年糕", "韩式年糕", "水磨年糕"]],
    ["粉丝", ["粉丝", "龙口粉丝", "红薯粉", "粉条", "宽粉", "苕粉"]],
    ["意面", ["意面", "意大利面", "意粉"]],
    ["方便面", ["方便面", "泡面", "方便面饼"]],
    ["面饼", ["面饼", "饼皮", "披萨饼底", "手抓饼", "飞饼", "馍", "白吉馍"]],
    ["莲藕", ["莲藕", "藕", "藕带"]],
    ["西兰花", ["西兰花", "西蓝花", "青花菜"]],
    ["南瓜", ["南瓜", "贝贝南瓜"]],
    ["玉米", ["玉米", "玉米粒", "甜玉米", "玉米棒"]],
    ["秋葵", ["秋葵"]],
    ["冬瓜", ["冬瓜"]],
    ["菠菜", ["菠菜"]],
    ["西葫芦", ["西葫芦", "角瓜"]],
    ["莴笋", ["莴笋", "莴苣"]],
    ["牛油果", ["牛油果", "鳄梨"]],
    ["苹果", ["苹果", "红富士"]],
    ["香蕉", ["香蕉"]],
    ["柠檬", ["柠檬"]],
    ["西瓜", ["西瓜", "西瓜瓤"]],
    ["菠萝", ["菠萝", "凤梨"]],
    ["西柚", ["西柚", "葡萄柚"]],
    ["山楂", ["山楂", "山楂糕"]],
    ["绿豆", ["绿豆"]],
    ["黄豆", ["黄豆", "大豆"]],
    ["蜂蜜", ["蜂蜜", "蜜糖"]],
    ["咖喱", ["咖喱", "咖喱块", "咖喱粉", "咖喱酱"]],
    ["黄油", ["黄油", "无盐黄油", "有盐黄油"]],
    ["椰浆", ["椰浆", "椰奶", "椰蓉", "椰丝"]],
    ["抹茶", ["抹茶", "抹茶粉"]],
    ["咖啡", ["咖啡", "咖啡粉", "浓缩咖啡"]]
  ];
  var PANTRY_LOOKUP = {};
  PANTRY_GROUPS.forEach(function (g) {
    g[1].forEach(function (alias) { PANTRY_LOOKUP[alias] = g[0]; });
  });
  // 小菜蓝面板里展示的常见食材（按类分组；点一下按 canonPantry 归档）
  var PANTRY_CHIP_GROUPS = [
    { label: "蔬菜 · 菌菇", tone: "veg", items: ["番茄", "土豆", "红薯", "茄子", "黄瓜", "胡萝卜", "洋葱", "青椒", "葱", "蒜", "姜", "香菜", "生菜", "青菜", "白菜", "西兰花", "南瓜", "玉米", "莲藕", "菠菜", "豆芽", "冬瓜", "西葫芦", "莴笋", "秋葵", "蘑菇", "金针菇", "木耳", "酸菜", "泡菜", "紫菜"] },
    { label: "肉 · 蛋 · 海鲜", tone: "meat", items: ["鸡蛋", "鸭蛋", "皮蛋", "鹌鹑蛋", "鸡肉", "牛肉", "猪肉", "排骨", "羊肉", "鸭肉", "虾", "鱼", "火腿", "腊肠", "肉松"] },
    { label: "主食 · 豆奶 · 杂粮", tone: "staple", items: ["面条", "米饭", "面粉", "豆腐", "米线", "河粉", "粉丝", "意面", "方便面", "面包", "年糕", "糯米", "小米", "燕麦", "花生", "红豆", "绿豆", "黄豆", "牛奶", "酸奶", "奶油", "芝士", "黄油"] },
    { label: "水果 · 其他", tone: "other", items: ["芒果", "苹果", "香蕉", "柠檬", "西瓜", "菠萝", "西柚", "牛油果", "山楂", "蜂蜜", "椰浆", "抹茶", "咖啡", "咖喱"] }
  ];

  function canonPantry(name) {
    var s = String(name == null ? "" : name).trim();
    if (!s) return "";
    if (PANTRY_LOOKUP[s]) return PANTRY_LOOKUP[s];
    for (var i = 0; i < PANTRY_GROUPS.length; i++) {
      var g = PANTRY_GROUPS[i];
      for (var j = 0; j < g[1].length; j++) {
        var alias = g[1][j];
        if (alias.length >= 2 && s.indexOf(alias) !== -1) return g[0];
      }
    }
    return s;
  }

  /* ------------------------------------------------------------------ *
   *  忌口
   * ------------------------------------------------------------------ */
  var AVOID_OPTIONS = [
    { id: "spicy", label: "辣", test: /(辣|花椒|藤椒|剁椒|泡椒|豆瓣|红油|酸辣|香辣|麻辣|水煮|冒菜|串串|钵钵鸡|毛血旺|辣子|椒麻|口味虾|香锅|干锅|胡辣)/ },
    { id: "cilantro", label: "香菜", test: /(香菜|芫荽)/ },
    { id: "scallion", label: "葱", test: /(葱)/ },
    { id: "garlic", label: "蒜", test: /(蒜)/ },
    { id: "seafood", label: "海鲜", test: /(海鲜|虾|蟹|鱼|鱿|贝|蛤|蚝|鲍(?!菇)|海参|海带|紫菜|墨鱼|章鱼|螺|海胆|鳗|海蜇)/ },
    { id: "beef", label: "牛肉", test: /(牛肉|肥牛|牛腩|牛杂|牛排|牛筋|牛丸|牛柳|牛肚|牛舌|牛尾|牛骨|牛里脊|牛腱|黄牛肉|牛肋)/ },
    { id: "lamb", label: "羊肉", test: /(羊肉|羊排|羊杂|羊蝎子|羊汤|烤羊|羊肚|手抓羊|羊腿|羊腩)/ },
    { id: "pork", label: "猪肉", test: /(猪|五花|里脊|培根|火腿|腊肉|腊肠|香肠|肉末|肉丝|肉片|扣肉|酥肉|烧肉|叉烧|狮子头|肉丸|肉饼|肉松|梅花肉|肉丁|鲜肉|咸肉|午餐肉|排骨|筒骨|肉夹|肉臊|杂酱|腊味|锅包肉|回锅肉|咕噜肉|白肉|烤肉|肉排|热狗|腊味)/ },
    { id: "organ", label: "内脏", test: /(肝|肚|肠|腰花|腰子|血旺|鸭血|毛血旺|脑花|鸡心|鸡胗|鸭胗|鸡杂|羊杂|牛杂|肥肠|卤煮|肺|黄喉)/ },
    { id: "nuts", label: "花生坚果", test: /(花生|坚果|核桃|腰果|杏仁|榛子|松子|开心果|芝麻|麻酱|宫保)/ },
    { id: "dairy", label: "奶/乳制品", test: /(牛奶|鲜奶|奶油|芝士|奶酪|乳酪|黄油|酸奶|炼乳|奶粉|奶茶|拿铁|双皮奶|姜撞奶|提拉米苏|巴斯克|蛋挞|蛋糕|布丁|曲奇|饼干|泡芙|可颂|贝果|华夫|铜锣烧|冰淇淋|雪糕|巧克力|披萨|马斯卡彭|奶昔|冰沙|奶盖|奶黄|奶香|奶酥|奶皮|奶豆腐|奶片|大福|起司)/ },
    { id: "egg", label: "蛋", test: /(蛋|鹌鹑蛋|皮蛋|咸蛋|蛋黄|蛋清|蛋挞|蛋炒|炒蛋|蛋卷|鸡蛋仔|蛋花)/ },
    { id: "gluten", label: "小麦/麸质", test: /(面|吐司|油条|饺子|馄饨|云吞|包子|小笼|生煎|馒头|烧饼|煎饼|馅饼|锅贴|烧卖|花卷|春卷|油饼|火烧|肉夹馍|凉皮|乌冬|披萨|汉堡|三明治|蛋挞|曲奇|饼干|泡芙|可颂|贝果|华夫|铜锣烧|鸡蛋仔|蛋卷|司康|提拉米苏|蛋黄酥|肉松小贝|炸鸡|泡面|烤麸|面筋|馍|酥皮|油酥|手指饼)/ },
    { id: "veg", label: "素食（不吃肉）", test: /(肉|鸡(?!蛋|精|腿菇)|鸭(?!蛋)|鹅|鱼(?!香)|虾|蟹|贝|蛤|蚝|鲍(?!菇)|海参|鱿|墨鱼|章鱼|螺|海胆|鳗|海蜇|排骨|火腿|培根|香肠|腊肠|肉松|肉馅|牛(?!奶|油果)|羊|驴|兔|猪|血旺|毛肚|肥肠|内脏|蚝油|高汤|骨汤|肉汤)/ }
  ];
  var AVOID_BY_ID = {};
  AVOID_OPTIONS.forEach(function (opt) { AVOID_BY_ID[opt.id] = opt; });

  function blockedByAvoid(dish, activeIds, customAvoid) {
    if (!dish || !dish.name) return false;
    var ids = activeIds || [];
    var meta = dish.meta || {};
    var hay = [dish.name].concat(meta.i || []).join(" ");
    var i;
    for (i = 0; i < ids.length; i++) {
      var opt = AVOID_BY_ID[ids[i]];
      if (!opt) continue;
      var subject = hay;
      if (opt.id === "seafood") subject = subject.replace(/鱼香/g, "");
      if (opt.id === "organ") subject = subject.replace(/肠粉|腊肠|香肠|火腿肠|烤肠|腊味/g, "");
      if (opt.test.test(subject)) return true;
    }
    var explicit = meta.x || [];
    for (i = 0; i < explicit.length; i++) {
      if (ids.indexOf(explicit[i]) !== -1) return true;
    }
    var customs = customAvoid || [];
    var pure = hay.replace(/\s+/g, "");
    for (i = 0; i < customs.length; i++) {
      if (customs[i] && pure.indexOf(customs[i]) !== -1) return true;
    }
    return false;
  }

  function avoidLabel(ids) {
    return (ids || []).map(function (id) { return AVOID_BY_ID[id] ? AVOID_BY_ID[id].label : id; });
  }
