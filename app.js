/* 今晚吃什么 · 小菜蓝 网页版 —— 应用脚本（由 src/01..05 合并生成，请改 src 后重新构建） */
/* 纯静态、无依赖：数据只存在浏览器 localStorage，不上传。 */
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

  /* ------------------------------------------------------------------ *
   *  存储：纯浏览器 localStorage（没有账号、没有服务器、没有小手机桥）
   * ------------------------------------------------------------------ */
  var LOCAL_KEYS = {
    dishes: "dinner_dishes_v1",
    meal_logs: "dinner_logs_v1",
    settings: "dinner_settings_v1",
    pantry: "xiaocailan_pantry_v1"
  };
  var SETTINGS_ID = "dinner-settings";
  var WEATHER_KIND_NAME = { mild: "天气不错", hot: "有点热", cold: "有点冷", rain: "下雨了", snow: "下雪了" };

  function storageErrorMessage() {
    return "浏览器没能保存数据（可能开了无痕模式，或存储空间满了）。";
  }
  function readLocalRows(name) {
    var key = LOCAL_KEYS[name];
    if (!key) return [];
    try {
      var raw = localStorage.getItem(key);
      var arr = raw ? JSON.parse(raw) : [];
      return Array.isArray(arr) ? arr : [];
    } catch (e) { return []; }
  }
  function writeLocalRows(name, rows) {
    var key = LOCAL_KEYS[name];
    if (!key) throw new Error("未知的数据类型：" + name);
    try {
      localStorage.setItem(key, JSON.stringify(rows));
    } catch (e) {
      throw new Error(storageErrorMessage());
    }
  }
  async function loadCollection(name) {
    return readLocalRows(name);
  }
  async function createRecord(collection, data) {
    var row = Object.assign({}, data, { id: data && data.id != null ? String(data.id) : "local_" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6) });
    var rows = readLocalRows(collection);
    rows.unshift(row);
    writeLocalRows(collection, rows);
    return row;
  }
  async function updateRecord(collection, id, patch) {
    var rows = readLocalRows(collection), found = false;
    rows = rows.map(function (r) {
      if (String(r.id) !== String(id)) return r;
      found = true;
      return Object.assign({}, r, patch);
    });
    if (!found) throw new Error("找不到这条记录。");
    writeLocalRows(collection, rows);
    return rows.filter(function (r) { return String(r.id) === String(id); })[0];
  }
  async function deleteRecord(collection, id) {
    writeLocalRows(collection, readLocalRows(collection).filter(function (r) { return String(r.id) !== String(id); }));
  }

  /* ------------------------------------------------------------------ *
   *  小工具
   * ------------------------------------------------------------------ */
  function esc(value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, function (ch) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch];
    });
  }
  function pad2(n) { return String(n).padStart(2, "0"); }
  function dateKey(d) { return d.getFullYear() + "-" + pad2(d.getMonth() + 1) + "-" + pad2(d.getDate()); }
  function todayKey() { return dateKey(new Date()); }
  function addDays(date, n) { var d = new Date(date.getTime()); d.setDate(d.getDate() + n); return d; }
  function parseTime(v) { var t = new Date(v).getTime(); return isFinite(t) ? t : 0; }
  function dateLabelCN(d) { return (d.getMonth() + 1) + "月" + d.getDate() + "日 " + ["周日", "周一", "周二", "周三", "周四", "周五", "周六"][d.getDay()]; }
  function relativeDayLabel(dateStr) {
    if (dateStr === todayKey()) return "今天";
    var y = addDays(new Date(), -1);
    if (dateStr === dateKey(y)) return "昨天";
    if (/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
      var p = dateStr.split("-");
      return Number(p[1]) + "月" + Number(p[2]) + "日";
    }
    return dateStr || "";
  }
  function timeHHMM(iso) {
    var d = new Date(iso);
    if (isNaN(d.getTime())) return "";
    return pad2(d.getHours()) + ":" + pad2(d.getMinutes());
  }
  function mealForDate(d) {
    var mins = d.getHours() * 60 + d.getMinutes();
    if (mins >= 5 * 60 && mins < 10 * 60 + 30) return "breakfast";
    if (mins >= 10 * 60 + 30 && mins < 14 * 60 + 30) return "lunch";
    if (mins >= 14 * 60 + 30 && mins < 17 * 60) return "tea";
    if (mins >= 17 * 60 && mins < 21 * 60 + 30) return "dinner";
    return "late";
  }
  function hashSeed(str) {
    var h = 2166136261;
    for (var i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return ((h >>> 0) % 10000) / 10000;
  }
  function uniqStrings(arr) {
    var out = [];
    (arr || []).forEach(function (x) { var s = String(x == null ? "" : x).trim(); if (s && out.indexOf(s) === -1) out.push(s); });
    return out;
  }
  function tasteTags(dish) {
    var t = traitsForDish(dish), tags = [];
    if (t.spicy) tags.push("够味");
    if (t.cold) tags.push("凉快"); else if (t.warm) tags.push("热乎");
    if (t.fried && tags.length < 2) tags.push("解馋");
    if (t.light && tags.length < 2) tags.push("清淡");
    if (t.rice && tags.length < 2) tags.push("管饱");
    if (!tags.length) tags.push("家常");
    return tags.slice(0, 2);
  }
  function lastLogForName(name, logs) {
    var last = null;
    for (var i = 0; i < (logs || []).length; i++) {
      var l = logs[i];
      if (!l || l.dishName !== name) continue;
      if (!last || parseTime(l.eatenAt) > parseTime(last.eatenAt)) last = l;
    }
    return last;
  }

  /* ------------------------------------------------------------------ *
   *  数据形状
   * ------------------------------------------------------------------ */
  function defaultSettings() {
    return { weatherPref: null, weatherCache: null, restrictions: [], customAvoid: [], favs: [], views: null, slotAuto: true, manualSlot: "" };
  }
  function normalizeDish(row) {
    if (!row || typeof row !== "object") return null;
    var name = String(row.name == null ? "" : row.name).replace(/\s+/g, " ").trim().slice(0, 24);
    if (!name) return null;
    var slots = Array.isArray(row.slots) ? row.slots.filter(function (s) { return !!MEALS[s]; }) : [];
    slots = MEAL_ORDER.filter(function (s) { return slots.indexOf(s) !== -1; });
    if (!slots.length) slots = ["lunch", "dinner"];
    var id = row.id != null ? String(row.id) : "dish_" + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
    return Object.assign({}, row, { id: id, name: name, slots: slots, createdAt: row.createdAt || new Date().toISOString() });
  }
  function normalizeLog(row) {
    if (!row || typeof row !== "object") return null;
    var eaten = new Date(row.eatenAt || Date.now());
    if (isNaN(eaten.getTime())) eaten = new Date();
    var id = row.id != null ? String(row.id) : "log_" + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
    var slot = MEALS[row.mealSlot] ? row.mealSlot : "dinner";
    var dishName = String(row.dishName == null ? "" : row.dishName).trim() || "这一顿";
    return Object.assign({}, row, {
      id: id,
      dishId: row.dishId != null ? String(row.dishId) : "",
      dishName: dishName,
      mealSlot: slot,
      mealDate: /^\d{4}-\d{2}-\d{2}$/.test(String(row.mealDate || "")) ? String(row.mealDate) : dateKey(eaten),
      eatenAt: eaten.toISOString()
    });
  }
  function normalizePantryItem(row) {
    if (!row || typeof row !== "object") return null;
    var name = String(row.name == null ? "" : row.name).replace(/\s+/g, " ").trim().slice(0, 20);
    if (!name) return null;
    var canon = canonPantry(name) || name;
    var id = row.id != null ? String(row.id) : "pantry_" + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
    return { id: id, name: name, canon: canon, urgent: !!row.urgent, addedAt: row.addedAt || new Date().toISOString() };
  }
  function normalizePref(p) {
    if (!p || typeof p !== "object") return null;
    var mode = p.mode === "geo" || p.mode === "city" || p.mode === "manual" ? p.mode : "manual";
    return { mode: mode, cityName: String(p.cityName || ""), lat: p.lat != null && isFinite(Number(p.lat)) ? Number(p.lat) : null, lon: p.lon != null && isFinite(Number(p.lon)) ? Number(p.lon) : null, manualKind: String(p.manualKind || "") };
  }
  function normalizeWeather(w) {
    if (!w || typeof w !== "object") return null;
    var kind = ["mild", "hot", "cold", "rain", "snow"].indexOf(w.kind) !== -1 ? w.kind : "mild";
    var temp = w.tempC === null || w.tempC === undefined || w.tempC === "" ? null : Number(w.tempC);
    if (temp !== null && !isFinite(temp)) temp = null;
    return {
      kind: kind,
      label: String(w.label || WEATHER_KIND_NAME[kind]),
      tempC: temp,
      code: w.code != null && isFinite(Number(w.code)) ? Number(w.code) : null,
      city: String(w.city || ""),
      source: String(w.source || "manual"),
      updatedAt: w.updatedAt || new Date().toISOString()
    };
  }
  function normalizeSettingsRecord(row) {
    if (!row || typeof row !== "object") return defaultSettings();
    var favs = Array.isArray(row.favs) ? row.favs.map(String) : [];
    var views = row.views && typeof row.views === "object" ? row.views : null;
    var normViews = null;
    if (views) {
      normViews = {};
      ["fridge", "explore"].forEach(function (k) {
        var v = views[k];
        if (v && MEALS[v.slot]) normViews[k] = { slot: v.slot, mode: v.mode === "explore" ? "explore" : "mix", round: Math.max(0, Math.floor(Number(v.round) || 0)) };
      });
    }
    return {
      weatherPref: normalizePref(row.weatherPref),
      weatherCache: normalizeWeather(row.weatherCache),
      restrictions: uniqStrings(row.restrictions),
      customAvoid: uniqStrings(row.customAvoid).slice(0, 20),
      favs: favs,
      views: normViews,
      slotAuto: row.slotAuto !== false,
      manualSlot: MEALS[row.manualSlot] ? row.manualSlot : ""
    };
  }
  async function saveSettingsRecord(record) {
    var full = Object.assign({}, state.settings, record, { id: SETTINGS_ID });
    writeLocalRows("settings", [full]);
    state.settings = normalizeSettingsRecord(full);
    state.slotAuto = state.settings.slotAuto;
    state.manualSlot = state.settings.manualSlot;
    return state.settings;
  }
  async function loadDishes() {
    var rows = await loadCollection("dishes");
    return rows.map(normalizeDish).filter(Boolean);
  }
  async function loadLogs() {
    var rows = await loadCollection("meal_logs");
    return rows.map(normalizeLog).filter(Boolean).sort(function (a, b) { return parseTime(b.eatenAt) - parseTime(a.eatenAt); });
  }
  async function loadSettings() {
    var rows = await loadCollection("settings");
    for (var i = 0; i < rows.length; i++) {
      if (String(rows[i].id) === SETTINGS_ID) return normalizeSettingsRecord(rows[i]);
    }
    return defaultSettings();
  }
  async function loadPantryRows() {
    var rows = await loadCollection("pantry");
    return rows.map(normalizePantryItem).filter(Boolean);
  }
  async function savePantryRows(items) {
    var clean = (items || []).map(normalizePantryItem).filter(Boolean).slice(0, 60);
    writeLocalRows("pantry", clean);
    return clean;
  }

  /* ------------------------------------------------------------------ *
   *  状态
   * ------------------------------------------------------------------ */
  var state = {
    loaded: false,
    slotAuto: true,
    slotId: mealForDate(new Date()),
    manualSlot: "",
    dateStr: todayKey(),
    dishes: [],
    logs: [],
    weather: null,
    settings: defaultSettings(),
    candidates: [],
    blockedCount: 0,
    shown: {},
    bridgeRound: 0,
    potOpen: false,
    viewMode: "fridge",
    round: 0,
    pantryItems: [],
    editDishId: null,
    slotDraft: ["lunch", "dinner"],
    deleteArmId: null,
    deleteTimer: 0,
    chosen: null,
    weatherBusy: null,
    weatherBusyText: "",
    weatherError: "",
    demoFilling: false,
    quotes: {}
  };
  var toastTimer = 0;

  function activeSlot() { return state.slotAuto ? mealForDate(new Date()) : (state.manualSlot || state.slotId); }
  function savedView(kind) { return state.settings.views && state.settings.views[kind] ? state.settings.views[kind] : null; }

  function toast(message) {
    var el = $("#toast");
    if (!el) return;
    el.textContent = message;
    el.classList.add("is-on");
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove("is-on"); }, 2600);
  }
  var lastFocusedBeforeOverlay = null;
  function showOverlay(id) {
    var el = document.getElementById(id);
    if (!el) return;
    if (!el.classList.contains("is-open")) {
      var active = document.activeElement;
      if (active && active !== document.body && !active.closest(".overlay.is-open")) lastFocusedBeforeOverlay = active;
    }
    el.classList.add("is-open");
    el.setAttribute("aria-hidden", "false");
  }
  function closeOverlay(id) {
    var el = document.getElementById(id);
    if (!el) return;
    el.classList.remove("is-open");
    el.setAttribute("aria-hidden", "true");
    if (lastFocusedBeforeOverlay && typeof lastFocusedBeforeOverlay.focus === "function" && document.contains(lastFocusedBeforeOverlay)) {
      try { lastFocusedBeforeOverlay.focus({ preventScroll: true }); } catch (e) {}
    }
    lastFocusedBeforeOverlay = null;
  }
  function findDishById(id) {
    for (var i = 0; i < state.dishes.length; i++) if (String(state.dishes[i].id) === String(id)) return state.dishes[i];
    return null;
  }

  /* ------------------------------------------------------------------ *
   *  天气：浏览器直连 Open-Meteo（免费、无需密钥；断网时手动选）
   * ------------------------------------------------------------------ */
  function weatherIcon(kind) {
    return { mild: "⛅", hot: "☀️", cold: "🧊", rain: "🌧️", snow: "❄️" }[kind] || "⛅";
  }
  function weatherKindName(kind) { return WEATHER_KIND_NAME[kind] || "天气不错"; }
  function weatherSummary(w) {
    if (!w) return "未设置";
    var bits = [w.label || weatherKindName(w.kind)];
    if (w.tempC !== null && w.tempC !== undefined && isFinite(Number(w.tempC))) bits.push(Math.round(Number(w.tempC)) + "°");
    return bits.join(" ");
  }
  function weatherKindFromCode(code, temp) {
    var c = Number(code);
    if ([51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 80, 81, 82, 95, 96, 99].indexOf(c) !== -1) return "rain";
    if ([71, 73, 75, 77, 85, 86].indexOf(c) !== -1) return "snow";
    var t = Number(temp);
    if (isFinite(t) && t >= 28) return "hot";
    if (isFinite(t) && t <= 12) return "cold";
    return "mild";
  }
  function weatherLabelFromCode(code) {
    var c = Number(code);
    if (c === 0) return "晴朗";
    if (c === 1) return "晴间多云";
    if (c === 2) return "多云";
    if (c === 3) return "阴天";
    if (c === 45 || c === 48) return "有雾";
    if ([51, 53, 55, 56, 57].indexOf(c) !== -1) return "毛毛雨";
    if ([61, 63, 65, 66, 67].indexOf(c) !== -1) return "下雨";
    if ([71, 73, 75, 77].indexOf(c) !== -1) return "下雪";
    if ([80, 81, 82].indexOf(c) !== -1) return "阵雨";
    if (c === 85 || c === 86) return "阵雪";
    if (c === 95 || c === 96 || c === 99) return "雷雨";
    return "天气一般";
  }
  function friendlyWeatherError(err) {
    var m = String((err && err.message) || err || "");
    if (/denied|permission|not allowed|拒绝|权限/i.test(m)) return "没有拿到定位权限；可以再试一次，或在下面手动选今天的天气。";
    if (/geolocation|定位/i.test(m)) return m;
    if (/network|fetch|timeout|Timed out|没回应|连不上|networkerror|load failed/i.test(m)) return "天气服务没连上，检查一下网络；也可以直接手动选今天的天气。";
    return m || "天气没取到，手动选一个吧。";
  }
  async function browserFetchJson(url, timeoutMs) {
    if (typeof fetch !== "function") throw new Error("这个浏览器不支持联网查天气，先手动选一个吧。");
    var controller = typeof AbortController !== "undefined" ? new AbortController() : null;
    var timer = controller ? setTimeout(function () { controller.abort(); }, timeoutMs || 15000) : 0;
    try {
      var res = await fetch(url, { method: "GET", headers: { "Accept": "application/json" }, signal: controller ? controller.signal : undefined });
      if (!res.ok) throw new Error("天气服务没回应（" + res.status + "）");
      return await res.json();
    } catch (err) {
      if (err && err.name === "AbortError") throw new Error("天气服务 timeout");
      if (err && /Failed to fetch|NetworkError|Load failed/i.test(String(err.message))) throw new Error("network fetch failed");
      throw err;
    } finally {
      if (timer) clearTimeout(timer);
    }
  }
  async function fetchWeatherAt(lat, lon, cityName) {
    var url = "https://api.open-meteo.com/v1/forecast?latitude=" + encodeURIComponent(lat) + "&longitude=" + encodeURIComponent(lon) + "&current=temperature_2m,apparent_temperature,weather_code,is_day&timezone=auto&forecast_days=1";
    var data = await browserFetchJson(url, 15000);
    var cur = data && data.current;
    if (!cur || cur.temperature_2m === null || cur.temperature_2m === undefined) throw new Error("天气数据不完整。");
    var temp = Number(cur.temperature_2m);
    if (!isFinite(temp)) throw new Error("天气数据不完整。");
    var code = Number(cur.weather_code);
    return { kind: weatherKindFromCode(code, temp), label: weatherLabelFromCode(code), tempC: Math.round(temp * 10) / 10, code: code, city: cityName || "", source: "live", updatedAt: new Date().toISOString() };
  }
  function browserGeolocation() {
    return new Promise(function (resolve, reject) {
      if (!navigator.geolocation) {
        reject(new Error("这个浏览器或当前网址不支持定位（定位需要 HTTPS 或 localhost）。"));
        return;
      }
      navigator.geolocation.getCurrentPosition(function (pos) {
        resolve({ lat: pos.coords.latitude, lng: pos.coords.longitude });
      }, function (err) {
        if (err && err.code === 1) reject(new Error("没有拿到定位权限（permission denied）。"));
        else reject(new Error("定位没成功，可以多试一次，或在下面手动选今天的天气。"));
      }, { enableHighAccuracy: false, timeout: 15000, maximumAge: 10 * 60 * 1000 });
    });
  }
  async function persistWeather(weather, pref) {
    await saveSettingsRecord({ weatherPref: pref, weatherCache: weather });
    state.weather = normalizeWeather(weather);
    state.weatherError = "";
    renderWeather();
    onContextChanged(true);
  }
  function renderWeatherState() {
    var box = $("#weatherStatus");
    if (!box) return;
    var html = "";
    if (state.weatherBusy) html = esc(state.weatherBusyText || "正在查天气…");
    else if (state.weatherError) html = "天气还没更新成功" + '<span class="ws-err">' + esc(state.weatherError) + "</span>";
    else if (state.weather) html = "现在记下的天气：" + esc(weatherIcon(state.weather.kind) + " " + weatherSummary(state.weather) + (state.weather.city ? " · " + state.weather.city : "") + (state.weather.source === "manual" ? " · 手动" : "")) + '<span class="ws-note">冷天偏热乎，热天偏清爽，下雨天偏暖胃。随时可以点下面的按钮改。</span>';
    else html = "还没设天气。不设置也能推荐，只是少了天气这一点参考。";
    box.innerHTML = html;
    box.classList.toggle("is-error", !!state.weatherError && !state.weatherBusy);
    var disabled = !!state.weatherBusy;
    ["#weatherGeoBtn", "#weatherCityBtn", "#weatherCityInput"].forEach(function (sel) { var el = $(sel); if (el) el.disabled = disabled; });
    $$("#manualWeatherGrid button").forEach(function (b) { b.disabled = disabled; var on = !!(state.weather && state.weather.source !== "live" && state.weather.kind === b.getAttribute("data-manual-weather")); b.classList.toggle("is-on", on && !disabled); });
  }
  function openWeatherOverlay() {
    state.weatherError = "";
    var pref = state.settings && state.settings.weatherPref;
    var input = $("#weatherCityInput");
    if (input && pref && pref.mode === "city" && pref.cityName) input.value = pref.cityName;
    renderWeatherState();
    showOverlay("weatherOverlay");
  }
  async function requestGeoWeather() {
    if (state.weatherBusy) return;
    state.weatherBusy = "geo";
    state.weatherBusyText = "正在定位并读取天气…";
    state.weatherError = "";
    renderWeatherState();
    var started = Date.now();
    try {
      var pos = await browserGeolocation();
      var w = await fetchWeatherAt(Number(pos.lat), Number(pos.lng), "附近");
      await persistWeather(w, { mode: "geo", cityName: "", lat: Number(pos.lat), lon: Number(pos.lng), manualKind: "" });
      closeOverlay("weatherOverlay");
      toast("天气记下了：" + weatherSummary(w));
    } catch (err) {
      console.warn("[dinner] 定位天气失败", err);
      state.weatherError = friendlyWeatherError(err);
      toast("天气没取到，可以手动选一个。");
    } finally {
      // 让「正在查」至少被看见一小会儿，避免闪烁
      var spent = Date.now() - started;
      if (spent < 350 && state.loaded) await new Promise(function (r) { setTimeout(r, 350 - spent); });
      state.weatherBusy = null;
      state.weatherBusyText = "";
      renderWeatherState();
    }
  }
  async function queryCityWeather() {
    if (state.weatherBusy) return;
    var input = $("#weatherCityInput");
    var city = input ? String(input.value || "").trim() : "";
    if (!city) { toast("先写个城市名，比如 杭州。"); if (input) input.focus(); return; }
    state.weatherBusy = "city";
    state.weatherBusyText = "正在查这座城市的天气…";
    state.weatherError = "";
    renderWeatherState();
    var started = Date.now();
    try {
      var geoUrl = "https://geocoding-api.open-meteo.com/v1/search?name=" + encodeURIComponent(city) + "&count=1&language=zh&format=json";
      var geoData = await browserFetchJson(geoUrl, 15000);
      var hit = geoData && geoData.results && geoData.results[0];
      if (!hit) throw new Error("没找到这座城市，换个名字试试。");
      var cityName = String(hit.name || city);
      var w = await fetchWeatherAt(Number(hit.latitude), Number(hit.longitude), cityName);
      await persistWeather(w, { mode: "city", cityName: cityName, lat: Number(hit.latitude), lon: Number(hit.longitude), manualKind: "" });
      closeOverlay("weatherOverlay");
      toast("天气记下了：" + weatherSummary(w) + " · " + cityName);
    } catch (err) {
      console.warn("[dinner] 城市天气失败", err);
      state.weatherError = friendlyWeatherError(err);
      toast("天气没取到，可以手动选一个。");
    } finally {
      var spent = Date.now() - started;
      if (spent < 350 && state.loaded) await new Promise(function (r) { setTimeout(r, 350 - spent); });
      state.weatherBusy = null;
      state.weatherBusyText = "";
      renderWeatherState();
    }
  }
  async function setManualWeather(kind) {
    if (state.weatherBusy) return;
    var labels = { mild: "正常", hot: "有点热", cold: "有点冷", rain: "下雨", snow: "下雪" };
    if (!labels[kind]) return;
    var w = { kind: kind, label: labels[kind], tempC: null, code: null, city: "", source: "manual", updatedAt: new Date().toISOString() };
    state.weatherBusy = "manual";
    state.weatherBusyText = "正在记下天气…";
    state.weatherError = "";
    renderWeatherState();
    try {
      await persistWeather(w, { mode: "manual", cityName: "", lat: null, lon: null, manualKind: kind });
      closeOverlay("weatherOverlay");
      toast("天气记下了：" + labels[kind]);
    } catch (err) {
      console.warn("[dinner] 手动天气保存失败", err);
      state.weatherError = "天气没记上：" + String((err && err.message) || "再试一次。");
      toast("天气没记上，再试一次。");
    } finally {
      state.weatherBusy = null;
      state.weatherBusyText = "";
      renderWeatherState();
    }
  }
  async function maybeRefreshWeather() {
    var pref = state.settings && state.settings.weatherPref;
    if (!pref || (pref.mode !== "city" && pref.mode !== "geo")) return;
    var age = state.weather && state.weather.updatedAt ? Date.now() - parseTime(state.weather.updatedAt) : Infinity;
    if (age < 30 * 60 * 1000) return;
    if (!isFinite(Number(pref.lat)) || !isFinite(Number(pref.lon))) return;
    try {
      var w = await fetchWeatherAt(Number(pref.lat), Number(pref.lon), pref.cityName || "");
      await persistWeather(w, pref);
    } catch (err) { console.warn("[dinner] 自动刷新天气失败", err); }
  }

  /* ------------------------------------------------------------------ *
   *  菜品气质、分类、像素小画
   * ------------------------------------------------------------------ */
  function traitsForDish(dish) {
    var meta = (dish && dish.meta) || {};
    var n = [dish && dish.name || ""].concat(meta.i || []).join(" ");
    var warm = /(汤|粥|面|粉|锅|炖|煲|麻辣烫|米线|馄饨|云吞|饺子|水饺|砂锅|冒菜|羹|饭|炒|焖|铁板|烤肉|咖喱|锅巴|热|包子|小笼|烫|煮|烤|饼|馍|油条|烧卖)/.test(n);
    var cold = /(凉皮|凉面|冷面|沙拉|轻食|寿司|刺身|冰|凉菜|凉拌|三明治|饭团|冷饮|酸奶|凉粉|水果|豆花|甜品|布丁|双皮奶|姜撞奶|杨枝甘露|大福|雪媚娘|糯米糍|驴打滚|抹茶)/.test(n);
    var spicy = /(辣|麻|川|湘|水煮|冒菜|火锅|串串|钵钵鸡|酸辣|剁椒|椒麻|红油|重口)/.test(n);
    var fried = /(炸|烤|煎|汉堡|披萨|薯条|烧烤|油条|锅贴|煎饼|铁板|红烧|糖醋|干锅|锅包肉|小贝|酥|肉夹馍|火烧)/.test(n);
    var light = /(粥|汤|面|粉|米线|馄饨|云吞|饺子|水饺|沙拉|轻食|三明治|寿司|蒸|煮|清炒|青菜|豆腐|蒸蛋|白灼|清汤|素|时蔬|西兰花|黄瓜|水果|酸奶|布丁)/.test(n);
    var rice = /(饭|盖饭|炒饭|拌饭|煲仔饭|焖饭|咖喱饭|便当|寿司|糍粑)/.test(n);
    return { warm: warm && !cold, cold: cold, spicy: spicy, fried: fried, light: light, rice: rice, group: dishGroup(dish) };
  }
  function dishGroup(dish) {
    var n = String((dish && dish.name) || "");
    if (/(拿铁|奶茶|咖啡|果汁|饮料|奶昔|冰沙|豆浆)/.test(n)) return "drink";
    if (/(蛋糕|提拉米苏|巴斯克|蛋挞|司康|布丁|双皮奶|姜撞奶|杨枝甘露|桂花糕|绿豆糕|驴打滚|荷花酥|糖葫芦|鸡蛋仔|蛋卷|铜锣烧|曲奇|肉松小贝|蛋黄酥|糯米糍|雪媚娘|华夫|泡芙|水果捞|肉桂卷|大福|班戟|汤圆|糖水|冰淇淋|雪糕|丸子（甜）)/.test(n)) return "dessert";
    if (/(面|粉|米线|馄饨|云吞|粉丝|粉条|豆腐脑)/.test(n)) return "noodle";
    if (/(饭|寿司)/.test(n)) return "rice";
    if (/(汤|粥|羹|锅|煲|麻辣烫|冒菜|豆浆|胡辣汤|关东煮)/.test(n)) return "soup";
    if (/(饺子|水饺|包子|小笼|生煎|馒头|花卷|烧卖|烧麦|锅贴|灌饼|馅饼|菜盒|肉夹馍|馍|火烧|烧饼|煎饼|窝头|可颂|贝果)/.test(n)) return "dough";
    if (/(沙拉|轻食|三明治|吐司|青菜|西兰花|凉拌|时蔬|生菜|水果)/.test(n)) return "light";
    if (/(汉堡|披萨|炸鸡|薯条|烤串|串串|串|烧烤|炸|烤肉|热狗)/.test(n)) return "fast";
    return "dish";
  }
  function glyphHtml(dish) {
    var g = dishGroup(dish);
    return '<span class="dish-glyph g-' + g + '" aria-hidden="true"><canvas width="64" height="64" data-glyph="' + g + '"></canvas></span>';
  }
  function paintGlyph(canvas, group) {
    if (!canvas || !canvas.getContext) return;
    var ctx = canvas.getContext("2d");
    if (!ctx) return;
    var g = group || "dish";
    var size = Math.max(canvas.width || 64, canvas.height || 64);
    ctx.clearRect(0, 0, size, size);
    ctx.save();
    ctx.scale(size / 64, size / 64);
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    var INK = "#33261f";
    var CREAM = "#fff4da", MUSTARD = "#f4b942", TOMATO = "#e2664a", LEAF = "#5b9f63", DEEP = "#376a41", BROWN = "#8b5a3c", WHITE = "#fffaf0", PINK = "#f2a9b5";
    function fs(color) { ctx.fillStyle = color; ctx.fill(); ctx.stroke(); }
    function rr(x, y, w, h, r) {
      ctx.beginPath();
      ctx.moveTo(x + r, y); ctx.lineTo(x + w - r, y); ctx.quadraticCurveTo(x + w, y, x + w, y + r);
      ctx.lineTo(x + w, y + h - r); ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
      ctx.lineTo(x + r, y + h); ctx.quadraticCurveTo(x, y + h, x, y + h - r);
      ctx.lineTo(x, y + r); ctx.quadraticCurveTo(x, y, x + r, y); ctx.closePath();
    }
    function steam(x, y0, y1) {
      ctx.save(); ctx.strokeStyle = INK; ctx.lineWidth = 2.6; ctx.globalAlpha = 0.45;
      ctx.beginPath(); ctx.moveTo(x, y0); ctx.bezierCurveTo(x - 4, y0 - 4, x + 4, y0 - 7, x, y1); ctx.stroke(); ctx.restore();
    }
    function face(cx, cy, gap, smile) {
      ctx.save(); ctx.fillStyle = INK;
      ctx.beginPath(); ctx.arc(cx - gap, cy, 2.1, 0, Math.PI * 2); ctx.arc(cx + gap, cy, 2.1, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = INK; ctx.lineWidth = 2.2; ctx.beginPath(); ctx.arc(cx, cy + smile, gap * 0.8, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke(); ctx.restore();
    }
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3.2;

    if (g === "noodle") {
      steam(24, 18, 8); steam(41, 16, 6);
      // 碗
      ctx.beginPath(); ctx.moveTo(7, 35); ctx.lineTo(57, 35); ctx.bezierCurveTo(54, 54, 10, 54, 7, 35); ctx.closePath(); fs("#f0a06c");
      // 面条
      ctx.save(); ctx.strokeStyle = "#f4b942"; ctx.lineWidth = 3.8;
      [17, 25, 33, 41].forEach(function (x) { ctx.beginPath(); ctx.moveTo(x - 1, 21); ctx.bezierCurveTo(x + 5, 25, x - 4, 29, x + 2, 35); ctx.stroke(); });
      ctx.restore();
      // 筷子
      ctx.save(); ctx.strokeStyle = BROWN; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(38, 8); ctx.lineTo(57, 30); ctx.moveTo(45, 6); ctx.lineTo(62, 27); ctx.stroke(); ctx.restore();
      // 碗沿
      ctx.strokeStyle = INK; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(5, 35); ctx.lineTo(59, 35); ctx.stroke(); ctx.lineWidth = 3.2;
      face(32, 43, 8, 2);
    } else if (g === "rice") {
      steam(26, 20, 9); steam(40, 18, 8);
      ctx.beginPath(); ctx.ellipse(32, 48, 26, 10, 0, 0, Math.PI * 2); fs("#e7c58c");
      ctx.beginPath(); ctx.moveTo(12, 47); ctx.bezierCurveTo(9, 24, 55, 24, 52, 47); ctx.closePath(); fs(WHITE);
      ctx.save(); ctx.fillStyle = "#e7d2a8";
      [[19, 36], [26, 30], [41, 34], [45, 42], [20, 44], [37, 26]].forEach(function (p) { ctx.beginPath(); ctx.ellipse(p[0], p[1], 2, 1.2, 0.5, 0, Math.PI * 2); ctx.fill(); });
      ctx.restore();
      ctx.beginPath(); ctx.arc(32, 33, 6, 0, Math.PI * 2); fs(TOMATO);
      ctx.beginPath(); ctx.moveTo(42, 30); ctx.quadraticCurveTo(49, 26, 50, 33); ctx.quadraticCurveTo(44, 34, 42, 30); ctx.closePath(); fs(LEAF);
      face(32, 43, 8, 2);
    } else if (g === "soup") {
      steam(22, 20, 8); steam(32, 18, 6); steam(42, 20, 8);
      ctx.save(); ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(8, 40, 5, Math.PI * 0.5, Math.PI * 1.5); ctx.stroke();
      ctx.beginPath(); ctx.arc(56, 40, 5, -Math.PI * 0.5, Math.PI * 0.5); ctx.stroke(); ctx.restore();
      ctx.beginPath(); ctx.moveTo(8, 31); ctx.lineTo(56, 31); ctx.bezierCurveTo(54, 56, 10, 56, 8, 31); ctx.closePath(); fs(TOMATO);
      ctx.beginPath(); ctx.ellipse(32, 32, 24, 6, 0, 0, Math.PI * 2); fs("#f6d48a");
      ctx.save();
      ctx.fillStyle = LEAF; ctx.beginPath(); ctx.ellipse(24, 32, 4, 2.2, 0.4, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(41, 31, 3.2, 2, -0.4, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = TOMATO; ctx.beginPath(); ctx.arc(33, 33, 2.2, 0, Math.PI * 2); ctx.fill(); ctx.restore();
      face(32, 43, 8, 2);
    } else if (g === "dough") {
      steam(25, 18, 8); steam(39, 17, 7);
      ctx.beginPath(); ctx.moveTo(7, 42); ctx.quadraticCurveTo(17, 21, 32, 18); ctx.quadraticCurveTo(47, 21, 57, 42); ctx.quadraticCurveTo(32, 53, 7, 42); ctx.closePath(); fs("#f3d79c");
      ctx.save(); ctx.lineWidth = 2.4;
      [19, 25, 32, 39, 45].forEach(function (x) { ctx.beginPath(); ctx.moveTo(x, x === 32 ? 21 : 22); ctx.lineTo(x + (x - 32) * -0.1, 29); ctx.stroke(); });
      ctx.restore();
      face(32, 40, 9, 1);
    } else if (g === "light") {
      // 沙拉碗：菜叶和番茄
      ctx.save();
      [[22, 27, -0.7], [32, 23, 0], [42, 27, 0.7]].forEach(function (p) {
        ctx.save(); ctx.translate(p[0], p[1]); ctx.rotate(p[2]); ctx.beginPath(); ctx.ellipse(0, 0, 9, 12, 0, 0, Math.PI * 2); fs(p[0] === 32 ? "#79b36f" : LEAF); ctx.restore();
      });
      ctx.restore();
      ctx.beginPath(); ctx.arc(40, 33, 4.2, 0, Math.PI * 2); fs(TOMATO);
      ctx.beginPath(); ctx.moveTo(8, 36); ctx.lineTo(56, 36); ctx.bezierCurveTo(52, 55, 12, 55, 8, 36); ctx.closePath(); fs(WHITE);
      ctx.save(); ctx.strokeStyle = LEAF; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(15, 44); ctx.quadraticCurveTo(32, 50, 49, 44); ctx.stroke(); ctx.restore();
      face(32, 43, 8, 1);
    } else if (g === "fast") {
      // 底层小面包
      rr(12, 42, 40, 9, 3); fs(MUSTARD);
      // 肉饼
      rr(9, 35, 46, 9, 3); fs(BROWN);
      // 芝士
      ctx.beginPath(); ctx.moveTo(9, 32); ctx.lineTo(55, 32); ctx.lineTo(50, 41); ctx.lineTo(30, 38); ctx.lineTo(22, 43); ctx.closePath(); fs("#f9d76b");
      // 顶层小面包
      ctx.beginPath(); ctx.moveTo(10, 32); ctx.bezierCurveTo(8, 7, 56, 7, 54, 32); ctx.closePath(); fs(MUSTARD);
      ctx.save(); ctx.fillStyle = WHITE;
      [[26, 20, -0.5], [36, 17, 0.3], [43, 23, 0.5], [20, 26, 0.2]].forEach(function (p) { ctx.beginPath(); ctx.ellipse(p[0], p[1], 2.6, 1.3, p[2], 0, Math.PI * 2); ctx.fill(); });
      ctx.restore();
    } else if (g === "dessert") {
      // 纸杯
      ctx.beginPath(); ctx.moveTo(18, 37); ctx.lineTo(46, 37); ctx.lineTo(42, 56); ctx.lineTo(22, 56); ctx.closePath(); fs(PINK);
      ctx.save(); ctx.strokeStyle = "#c97a8a"; ctx.lineWidth = 2.2;
      [24, 32, 40].forEach(function (x) { ctx.beginPath(); ctx.moveTo(x, 40); ctx.lineTo(x + (32 - x) * 0.25, 53); ctx.stroke(); });
      ctx.restore();
      // 奶油顶
      ctx.beginPath(); ctx.moveTo(16, 38); ctx.bezierCurveTo(12, 30, 20, 24, 23, 24); ctx.bezierCurveTo(23, 12, 39, 10, 41, 20); ctx.bezierCurveTo(50, 19, 53, 30, 48, 38); ctx.closePath(); fs(CREAM);
      // 樱桃
      ctx.beginPath(); ctx.arc(31, 14, 5, 0, Math.PI * 2); fs(TOMATO);
      ctx.save(); ctx.strokeStyle = DEEP; ctx.lineWidth = 2.2; ctx.beginPath(); ctx.moveTo(32, 9); ctx.quadraticCurveTo(36, 5, 39, 7); ctx.stroke(); ctx.restore();
      // 彩针
      ctx.save(); ctx.lineWidth = 2.4;
      ctx.strokeStyle = TOMATO; ctx.beginPath(); ctx.moveTo(22, 32); ctx.lineTo(25, 30); ctx.stroke();
      ctx.strokeStyle = LEAF; ctx.beginPath(); ctx.moveTo(37, 29); ctx.lineTo(40, 31); ctx.stroke();
      ctx.strokeStyle = "#86bccb"; ctx.beginPath(); ctx.moveTo(28, 34); ctx.lineTo(30, 35); ctx.stroke(); ctx.restore();
    } else if (g === "drink") {
      // 吸管
      ctx.save(); ctx.strokeStyle = TOMATO; ctx.lineWidth = 4.5; ctx.beginPath(); ctx.moveTo(38, 24); ctx.lineTo(45, 5); ctx.stroke(); ctx.restore();
      // 杯身
      ctx.beginPath(); ctx.moveTo(16, 24); ctx.lineTo(48, 24); ctx.lineTo(43, 56); ctx.lineTo(21, 56); ctx.closePath(); fs(WHITE);
      // 奶茶
      ctx.save(); ctx.fillStyle = "#efc58f"; ctx.beginPath(); ctx.moveTo(19, 30); ctx.lineTo(45, 30); ctx.lineTo(41, 52); ctx.lineTo(23, 52); ctx.closePath(); ctx.fill(); ctx.restore();
      // 珍珠
      ctx.save(); ctx.fillStyle = BROWN;
      [[26, 49], [32, 50], [38, 48], [29, 44], [36, 43]].forEach(function (p) { ctx.beginPath(); ctx.arc(p[0], p[1], 2.6, 0, Math.PI * 2); ctx.fill(); });
      ctx.restore();
      // 杯口 + 盖
      ctx.beginPath(); ctx.moveTo(16, 24); ctx.lineTo(48, 24); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(13, 24); ctx.bezierCurveTo(15, 16, 22, 19, 24, 14); ctx.quadraticCurveTo(32, 8, 40, 14); ctx.bezierCurveTo(42, 19, 49, 16, 51, 24); ctx.closePath(); fs("#fff4da");
      // 小手
      face(32, 37, 6, 1);
    } else {
      // 一盘热菜
      ctx.beginPath(); ctx.ellipse(32, 47, 27, 10, 0, 0, Math.PI * 2); fs(WHITE);
      steam(24, 22, 9); steam(40, 21, 8);
      ctx.beginPath(); ctx.moveTo(15, 44); ctx.bezierCurveTo(14, 24, 50, 24, 49, 44); ctx.quadraticCurveTo(32, 51, 15, 44); ctx.closePath(); fs("#e9a05e");
      ctx.save();
      ctx.fillStyle = TOMATO; ctx.beginPath(); ctx.arc(25, 36, 4, 0, Math.PI * 2); ctx.arc(40, 39, 3.4, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = LEAF; ctx.beginPath(); ctx.ellipse(33, 32, 5, 2.6, -0.5, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(37, 44, 4, 2.2, 0.4, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
      face(32, 44, 8, 1);
    }
    ctx.restore();
  }
  function paintGlyphs(root) {
    var scope = root && root.querySelectorAll ? root : document;
    var canvases = scope.querySelectorAll ? Array.prototype.slice.call(scope.querySelectorAll("canvas[data-glyph]")) : [];
    if (scope.matches && scope.matches("canvas[data-glyph]") && canvases.indexOf(scope) === -1) canvases.push(scope);
    canvases.forEach(function (c) {
      var group = c.getAttribute("data-glyph");
      if (c.getAttribute("data-painted") === group) return;
      paintGlyph(c, group);
      c.setAttribute("data-painted", group);
    });
  }

  /* ------------------------------------------------------------------ *
   *  菜单、菜本、小菜蓝 → 候选菜与推荐
   * ------------------------------------------------------------------ */
  function libraryCandidate(raw) {
    return { id: "lib:" + raw.n, source: "lib", name: raw.n, slots: raw.s.slice(), meta: { i: raw.i.slice(), r: raw.r, x: raw.x.slice() } };
  }
  function homeCandidate(dish) {
    return { id: "home:" + dish.id, source: "home", dishId: dish.id, name: dish.name, slots: dish.slots.slice(), meta: {} };
  }
  function buildPantryIndex() {
    var idx = {};
    (state.pantryItems || []).forEach(function (it) {
      var c = it.canon || canonPantry(it.name);
      if (!c) return;
      if (!idx[c]) idx[c] = { canonical: c, names: [], urgent: false };
      var rec = idx[c];
      if (rec.names.indexOf(it.name) === -1) rec.names.push(it.name);
      if (it.urgent) rec.urgent = true;
    });
    return idx;
  }
  function pantryCanonicalsForCandidate(cand) {
    var meta = cand.meta || {};
    var out = [];
    if (meta.i && meta.i.length) {
      meta.i.forEach(function (ing) { var c = canonPantry(ing); if (c && out.indexOf(c) === -1) out.push(c); });
      return out;
    }
    var n = String(cand.name || "");
    PANTRY_GROUPS.forEach(function (g) {
      var hit = g[1].some(function (alias) { return alias.length >= 2 && n.indexOf(alias) !== -1; });
      if (hit && out.indexOf(g[0]) === -1) out.push(g[0]);
    });
    return out;
  }
  function pantryMatchFor(cand, index) {
    var idx = index || state._pantryIndex || {};
    var hits = [];
    pantryCanonicalsForCandidate(cand).forEach(function (c) { if (idx[c]) hits.push(idx[c]); });
    var urgent = false;
    hits.forEach(function (h) { if (h.urgent) urgent = true; });
    return { hits: hits, urgent: urgent };
  }

  /* 根据当前饭点、模式（mix = 常吃 + 新菜；explore = 只看新菜）构建候选 */
  function buildCandidates(slot, mode) {
    var ids = state.settings.restrictions || [];
    var customs = state.settings.customAvoid || [];
    state._pantryIndex = buildPantryIndex();
    var homeAll = state.dishes.map(homeCandidate);
    var homeNames = {};
    homeAll.forEach(function (c) { homeNames[c.name] = true; });
    var homeForSlot = homeAll.filter(function (c) { return c.slots.indexOf(slot) !== -1; });
    var homeAllowed = homeForSlot.filter(function (c) { return !blockedByAvoid(c, ids, customs); });
    var libForSlotAll = DISH_LIB.map(libraryCandidate).filter(function (c) { return c.slots.indexOf(slot) !== -1 && !homeNames[c.name]; });
    var libAllowed = libForSlotAll.filter(function (c) { return !blockedByAvoid(c, ids, customs); });
    var homeBlockedCount = homeAll.filter(function (c) { return blockedByAvoid(c, ids, customs); }).length;
    var libBlockedCount = libForSlotAll.length - libAllowed.length;
    state.blockedCount = homeBlockedCount + libBlockedCount;
    state.explorePoolSize = libAllowed.length;
    state.mixPoolSize = homeAllowed.length + libAllowed.length;
    var pool = [];
    var note = "";
    var actualMode = mode === "explore" ? "explore" : "mix";
    if (actualMode === "explore") {
      pool = libAllowed;
      if (!pool.length) { pool = homeAllowed.concat(libAllowed); actualMode = "mix"; note = "今天没有别的新菜了，先看看这些。"; }
    } else {
      pool = homeAllowed.concat(libAllowed);
    }
    if (!pool.length) {
      note = ids.length || customs.length ? "忌口卡得有点严，这顿没有能推荐的菜。去「忌口」里放宽一点试试。" : "菜本还是空的，先去「我的菜单」添几道爱吃的。";
    }
    return { pool: pool, mode: actualMode, note: note };
  }

  function computeSuggestions(pool, round) {
    var slot = activeSlot();
    if (!pool || !pool.length) { state.suggestions = []; return []; }
    var wk = state.weather && state.weather.kind ? state.weather.kind : "";
    var favs = state.settings.favs || [];
    var idx = state._pantryIndex || {};
    var scored = pool.map(function (cand, i) {
      var t = traitsForDish(cand);
      var f = pantryMatchFor(cand, idx);
      var noise = hashSeed(String(cand.id) + "|" + state.dateStr + "|" + slot + "|" + round);
      var score = 44 + noise * 22;
      if (f.hits.length) {
        // 小菜蓝优先：能用到现成食材的菜，明显排在用不上的菜前面
        score += 70 + Math.min(3, f.hits.length) * 20;
        if (f.urgent) score += 12;
      }
      var last = lastLogForName(cand.name, state.logs);
      var days = last ? (Date.now() - parseTime(last.eatenAt)) / 86400000 : Infinity;
      if (!last) score += 10;
      else if (days < 0.8) score -= 55;
      else if (days < 2) score -= 30;
      else if (days < 4) score -= 10;
      else if (days >= 7) score += 6;
      if (last && last.mealSlot === slot && days < 1.6) score -= 8;
      if (wk === "hot") {
        if (t.cold) score += 18;
        if (t.warm) score -= 4;
        if (t.spicy) score -= 8;
        if (t.fried) score -= 4;
        if (t.light) score += 6;
      } else if (wk === "cold") {
        if (t.warm) score += 16;
        if (t.spicy) score += 4;
        if (t.cold) score -= 14;
        if (t.light) score += 2;
      } else if (wk === "rain" || wk === "snow") {
        if (t.warm) score += 16;
        if (t.cold) score -= 12;
        if (t.light) score += 2;
      } else if (wk === "mild") {
        if (t.light) score += 4;
      }
      if (slot === "breakfast") {
        if (t.light) score += 5;
        if (t.fried) score -= 4;
        if (t.spicy) score -= 8;
      } else if (slot === "lunch") {
        if (t.rice) score += 4;
        if (t.fried) score += 3;
      } else if (slot === "tea") {
        if (t.light) score += 3;
        if (t.spicy) score -= 8;
        if (t.group === "dessert" || t.group === "drink") score += 10;
      } else if (slot === "dinner") {
        if (t.warm) score += 4;
        if (t.light) score += 3;
        if (t.fried) score -= 2;
      } else if (slot === "late") {
        if (t.light) score += 6;
        if (t.spicy) score -= 8;
        if (t.fried) score -= 6;
        if (t.group === "noodle" || t.group === "soup") score += 5;
      }
      if (favs.indexOf(cand.name) !== -1) score += 4;
      score -= (state.shown[cand.id] || 0) * 32;
      return { cand: cand, traits: t, fridge: f, last: last, days: days, score: score, used: false };
    });
    var picked = [];
    var want = Math.min(3, scored.length);
    while (picked.length < want) {
      var best = null, bestVal = -Infinity;
      for (var i = 0; i < scored.length; i++) {
        var it = scored[i];
        if (it.used) continue;
        var sc = it.score;
        for (var j = 0; j < picked.length; j++) {
          if (picked[j].traits.group === it.traits.group) sc -= 11;
        }
        if (sc > bestVal) { bestVal = sc; best = it; }
      }
      if (!best) break;
      best.used = true;
      picked.push(best);
    }
    var ideas = picked.map(function (it, i) {
      state.shown[it.cand.id] = (state.shown[it.cand.id] || 0) + 1;
      var tags = tasteTags(it.cand);
      return {
        rank: i + 1,
        id: it.cand.id,
        source: it.cand.source,
        name: it.cand.name,
        dishId: it.cand.dishId || "",
        tags: tags,
        fridge: it.fridge,
        reason: reasonFor(it, slot),
        isNew: it.cand.source === "lib",
        isFav: favs.indexOf(it.cand.name) !== -1,
        traits: it.traits,
        cand: it.cand
      };
    });
    state.suggestions = ideas;
    return ideas;
  }
  function reasonFor(item, slot) {
    var f = item.fridge;
    if (f && f.hits.length) {
      var names = [];
      f.hits.forEach(function (h) { h.names.forEach(function (n) { if (names.indexOf(n) === -1) names.push(n); }); });
      if (f.urgent) {
        // 只点名真正标了「先吃」的食材，不能拿同一道菜里其他普通食材顶替
        var urgentNames = [];
        f.hits.forEach(function (h) {
          if (!h.urgent) return;
          h.names.forEach(function (n) { if (urgentNames.indexOf(n) === -1) urgentNames.push(n); });
        });
        return "小菜蓝里的" + urgentNames.slice(0, 2).join("、") + "标了先吃，先安排它";
      }
      return "小菜蓝里有" + names.slice(0, 2).join("、") + (f.hits.length > 2 ? " 等" : "");
    }
    var wk = state.weather && state.weather.kind ? state.weather.kind : "";
    var t = item.traits;
    if (wk === "hot" && t.cold) return "热天，来点凉的";
    if ((wk === "cold" || wk === "snow") && t.warm) return "天冷，想吃点热乎的";
    if (wk === "rain" && t.warm) return "下雨天，热乎一点";
    if (!item.last) return item.cand.source === "lib" ? "没吃过，试试看" : "还没做过，试试看";
    if (item.days >= 7) return "一周没吃了";
    if (item.days >= 3) return "有几天没吃了";
    if (item.last && item.last.mealSlot === slot && item.days < 1.6) return "这顿换换样";
    return "换个口味";
  }
  function dishPantryHitsForName(name) {
    var cand = { name: name, meta: {} };
    var idx = state._pantryIndex || (state._pantryIndex = buildPantryIndex());
    return pantryMatchFor(cand, idx);
  }

  /* ------------------------------------------------------------------ *
   *  画面
   * ------------------------------------------------------------------ */
  function slotText(slots) {
    var list = MEAL_ORDER.filter(function (s) { return (slots || []).indexOf(s) !== -1; });
    if (!list.length) return "午饭 · 晚饭";
    if (list.length === MEAL_ORDER.length) return "每顿都能吃";
    return list.map(function (s) { return MEALS[s].short; }).join(" · ");
  }

  function renderAvoidBadge() {
    var button = $("#avoidBtn"), count = $("#avoidCount");
    if (!button || !count) return;
    var n = (state.settings.restrictions || []).length + (state.settings.customAvoid || []).length;
    count.textContent = String(n);
    count.classList.toggle("is-zero", !n);
    button.setAttribute("aria-label", n ? "忌口表，已避开 " + n + " 项" : "忌口表，还没有忌口");
  }

  function renderStatus() {
    var dateEl = $("#dateLine");
    if (dateEl) dateEl.textContent = dateLabelCN(new Date());
    var slot = activeSlot();
    var pill = $("#mealPill");
    if (pill) {
      pill.textContent = MEALS[slot].short + (state.slotAuto ? " · 跟着时间" : "") + " ▾";
      pill.setAttribute("aria-label", "现在这一顿：" + MEALS[slot].label + "。点这里改");
    }
    var wb = $("#weatherBtn");
    if (wb) {
      var w = state.weather;
      wb.setAttribute("data-kind", w && w.kind ? w.kind : "none");
      var glyph = $(".weather-glyph", wb), text = $(".weather-text", wb);
      var short = { mild: "云", hot: "晴", cold: "冷", rain: "雨", snow: "雪" };
      if (glyph) glyph.textContent = w && w.kind ? (short[w.kind] || "天") : "天";
      if (text) text.textContent = w ? weatherSummary(w) : "设天气";
      wb.setAttribute("aria-label", w ? "天气：" + weatherSummary(w) + "。点这里修改" : "设置天气");
    }
    renderAvoidBadge();
  }

  function renderWeather() {
    renderStatus();
    renderWeatherState();
  }

  function renderMiniLinks() {
    var count = state.dishes.length;
    var m1 = $("#menuCountMini");
    if (m1) m1.textContent = count ? count + " 道常吃" : "还没写菜";
    var m2 = $("#recentMini");
    if (m2) {
      var latest = null;
      state.logs.forEach(function (l) {
        if (!latest || parseTime(l.eatenAt) > parseTime(latest.eatenAt)) latest = l;
      });
      m2.textContent = latest ? relativeDayLabel(latest.mealDate) + " · " + latest.dishName : "还没有记录";
    }
    var pm = $("#pantryMini");
    if (pm) {
      var items = state.pantryItems || [];
      if (!items.length) pm.textContent = "还是空的 · 点点现成食材进来";
      else {
        var names = items.map(function (it) { return it.name; });
        pm.textContent = names.slice(0, 2).join("、") + (names.length > 2 ? " 等" : "") + " " + names.length + " 样 · 优先给你推荐";
      }
    }
  }

  /* ---------------- 那一口像素小锅 ---------------- */
  function pixelPot(ctx) {
    if (!ctx) return;
    ctx.clearRect(0, 0, 96, 100);
    ctx.imageSmoothingEnabled = false;
    function px(x, y, w, h, color) { ctx.fillStyle = color; ctx.fillRect(x * 2, y * 2, w * 2, h * 2); }
    var INK = "#33261f", TOMATO = "#e2664a", TOMATO_D = "#b9432f", LID = "#d45f45";
    var MUSTARD = "#f4b942", LIGHT = "#ffe09a", PINK = "#f4a891", CREAM = "#fff4d8";

    px(9, 47, 30, 1, "rgba(51,38,31,.16)");
    if (!state.potOpen) {
      // 两只小脚
      px(14, 45, 6, 2, INK);
      px(28, 45, 6, 2, INK);
      // 锅身
      px(10, 22, 28, 23, INK);
      px(12, 23, 24, 20, TOMATO);
      px(14, 43, 20, 2, TOMATO_D);
      px(14, 26, 2, 10, "#f08a6e");
      px(15, 26, 1, 6, "#ffc2a3");
      // 小耳朵
      px(6, 28, 4, 5, INK); px(7, 29, 2, 3, MUSTARD);
      px(38, 28, 4, 5, INK); px(39, 29, 2, 3, MUSTARD);
      // 小脸
      px(17, 30, 2, 3, INK); px(29, 30, 2, 3, INK);
      px(17, 30, 1, 1, CREAM); px(29, 30, 1, 1, CREAM);
      px(14, 34, 3, 2, PINK); px(31, 34, 3, 2, PINK);
      px(22, 34, 4, 1, INK); px(21, 33, 1, 1, INK); px(26, 33, 1, 1, INK);
      // 锅盖
      px(18, 12, 12, 1, INK);
      px(15, 13, 18, 1, INK);
      px(12, 14, 24, 1, INK);
      px(10, 15, 28, 4, INK);
      px(19, 13, 10, 1, LID);
      px(16, 14, 16, 1, LID);
      px(13, 15, 22, 3, LID);
      px(16, 15, 3, 1, "#ffe1c4");
      px(21, 16, 12, 2, TOMATO_D);
      px(9, 19, 30, 3, INK);
      px(11, 20, 26, 1, MUSTARD);
      px(13, 20, 4, 1, LIGHT);
      // 盖钮
      px(22, 9, 4, 3, INK);
      px(23, 10, 2, 1, MUSTARD);
    } else {
      // 两只小脚
      px(14, 46, 6, 2, INK);
      px(28, 46, 6, 2, INK);
      // 锅身
      px(10, 24, 28, 21, INK);
      px(12, 26, 24, 17, TOMATO);
      px(14, 42, 20, 2, TOMATO_D);
      px(14, 29, 2, 8, "#f08a6e");
      px(15, 29, 1, 5, "#ffc2a3");
      // 小耳朵
      px(6, 30, 4, 5, INK); px(7, 31, 2, 3, MUSTARD);
      px(38, 30, 4, 5, INK); px(39, 31, 2, 3, MUSTARD);
      // 敞开的锅口和里面的汤料
      px(8, 19, 32, 5, INK);
      px(10, 20, 28, 2, "#6b3a2a");
      px(12, 20, 24, 1, "#f4b942");
      px(14, 20, 4, 2, TOMATO);
      px(22, 19, 4, 2, "#8fbf7a");
      px(29, 20, 4, 1, CREAM);
      px(31, 20, 2, 1, MUSTARD);
      px(10, 22, 28, 2, MUSTARD);
      px(12, 22, 4, 1, LIGHT);
      px(32, 22, 4, 1, LIGHT);
      // 开心的小脸
      px(17, 31, 1, 1, INK); px(18, 32, 2, 1, INK); px(20, 31, 1, 1, INK);
      px(27, 31, 1, 1, INK); px(28, 32, 2, 1, INK); px(30, 31, 1, 1, INK);
      px(14, 35, 3, 2, PINK); px(31, 35, 3, 2, PINK);
      px(22, 35, 4, 1, INK); px(21, 34, 1, 1, INK); px(26, 34, 1, 1, INK);
      px(23, 36, 2, 1, "#6b3a2a");
      // 掀到一边的锅盖
      px(38, 1, 3, 3, INK); px(39, 2, 1, 1, MUSTARD);
      px(34, 4, 10, 2, INK);
      px(31, 6, 17, 2, INK);
      px(29, 8, 21, 2, INK);
      px(35, 5, 8, 1, LID);
      px(32, 7, 15, 1, LID);
      px(31, 8, 17, 1, TOMATO_D);
      px(32, 7, 2, 1, "#ffe1c4");
    }
  }

  function paintPot() {
    var canvas = $("#potCanvas");
    if (!canvas || !canvas.getContext) return;
    pixelPot(canvas.getContext("2d"));
  }
  function paintBrandCanvas() {
    var canvas = $("#brandCanvas");
    if (!canvas || !canvas.getContext) return;
    pixelPot(canvas.getContext("2d"));
  }

  /* ---------------- 推荐结果 ---------------- */
  function pickMode() { return state.viewMode === "explore" ? "explore" : "fridge"; }
  function pickerTitle(slot) { return MEALS[slot] ? MEALS[slot].title : "这顿吃什么？"; }

  function renderPickerHead() {
    var slot = activeSlot();
    var meal = MEALS[slot];
    var k = $("#pickerKicker"), t = $("#pickerTitle");
    if (k) k.textContent = meal.kicker;
    if (t) t.textContent = meal.title;
    var explore = pickMode() === "explore";
    var sub = explore
      ? "这一锅只翻没试过的新菜。"
      : "常吃的和没试过的都有；小菜蓝里现成的食材，会先排到前面来。";
    if (state.blockedCount > 0) sub += "按忌口避开了 " + state.blockedCount + " 道。";
    var se = $("#pickerSub");
    if (se) se.textContent = sub;
    var rb = $("#roundBadge");
    if (rb) rb.textContent = "第 " + (state.round + 1) + " 锅";
    var eb = $("#exploreBtn");
    if (eb) {
      eb.textContent = explore ? "回到混搭推荐" : "来点新鲜的";
      eb.classList.toggle("is-on", explore);
      eb.setAttribute("aria-pressed", explore ? "true" : "false");
    }
    var tip = $("#menuTip");
    if (tip) {
      var text = state.modeNote || "";
      if (!text) {
        if (explore) text = "只端没写过的新菜。合口味就点菜下面「＋ 收进我的常吃」，小锅下次就认得它了。";
        else if (!(state.pantryItems || []).length) text = "把家里现成的食材放进「小菜蓝」，小锅会优先翻能用上它们的菜。";
        else if (state.explorePoolSize) text = "小菜蓝优先，没试过的新菜也在锅里换着翻。点「来点新鲜的」可以只看没试过的。";
        else text = "小菜蓝优先；嫌太熟，可以点「来点新鲜的」翻翻菜本。";
      }
      tip.textContent = text;
    }
  }

  function pantryParts(fridge) {
    var parts = [];
    ((fridge && fridge.hits) || []).slice(0, 3).forEach(function (h) {
      var name = (h.names && h.names[0]) || h.canonical;
      if (name) parts.push(name + (h.urgent ? "（先吃）" : ""));
    });
    return parts;
  }

  function renderPantryStrip() {
    var el = $("#fridgeStrip");
    if (!el) return;
    var items = state.pantryItems || [];
    el.setAttribute("data-state", items.length ? "ready" : "idle");
    var html = '<div class="fs-head"><span class="fs-tag">小菜蓝</span>';
    if (items.length) {
      html += '<span class="fs-items">';
      items.slice(0, 5).forEach(function (it) {
        html += '<span class="fs-item' + (it.urgent ? " is-urgent" : "") + '">' + esc(it.name) + "</span>";
      });
      if (items.length > 5) html += '<span class="fs-more">+' + (items.length - 5) + "</span>";
      html += '</span><span class="fs-refresh" aria-hidden="true">›</span></div>';
      html += '<span class="fs-hint">小菜蓝里有的，会先排到前面来。点这里添减食材。</span>';
    } else {
      html += '<span class="fs-text">还是空的，点点现成食材进来</span><span class="fs-refresh" aria-hidden="true">›</span></div>';
      html += '<span class="fs-hint">点这里把家里现成的食材放进来，小锅优先给你推荐。</span>';
    }
    el.innerHTML = html;
  }

  function renderSuggestions() {
    var list = $("#suggestionList");
    if (!list) return;
    var ideas = state.suggestions || [];
    var explore = pickMode() === "explore";
    if (!ideas.length) {
      var empty = state.modeNote || (explore ? "菜本里能翻的都已经写过一遍了。换回混搭推荐，或者去菜单里加几道新的。" : "这锅暂时没翻出合适的菜。换一批，或者去「我的菜单」添几道常吃的。");
      list.innerHTML = '<div class="list-empty">' + esc(empty) + "</div>";
      return;
    }
    var html = "";
    ideas.forEach(function (s) {
      var saved = state.dishes.some(function (d) { return d.name === s.name; });
      var region = s.cand && s.cand.meta && s.cand.meta.r && s.cand.meta.r !== "家常" ? s.cand.meta.r : "";
      var matched = pantryParts(s.fridge);
      html += '<article class="pick-card' + (s.rank === 1 ? " is-top" : "") + '">';
      html += '<button type="button" class="pick-hit" data-pick="' + esc(s.id) + '" aria-label="就吃 ' + esc(s.name) + '">';
      html += '<span class="pick-rank">' + (s.rank < 10 ? "0" : "") + s.rank + "</span>";
      html += glyphHtml({ name: s.name });
      html += '<span class="pick-main">';
      html += '<span class="pick-name-line"><span class="pick-name">' + esc(s.name) + "</span>";
      if (s.isNew) html += '<span class="tag tag-new">没试过</span>';
      if (s.isFav) html += '<span class="tag tag-fav">心头好</span>';
      html += "</span>";
      html += '<span class="pick-meta">';
      (s.tags || []).forEach(function (t) { html += '<span class="mini-tag">' + esc(t) + "</span>"; });
      if (region) html += '<span class="mini-tag">' + esc(region) + "</span>";
      html += "</span>";
      if (matched.length) html += '<span class="pick-fridge">小菜蓝里有 · ' + esc(matched.join("、")) + "</span>";
      html += '<span class="pick-reason">' + esc(s.reason || "") + "</span>";
      html += "</span>";
      html += '<span class="pick-cta">就它<em>›</em></span>';
      html += "</button>";
      html += '<button type="button" class="pick-save" data-save="' + esc(s.id) + '">' + (saved ? "已收进我的常吃" : "＋ 收进我的常吃") + "</button>";
      html += "</article>";
    });
    list.innerHTML = html;
    paintGlyphs(list);
  }

  function renderPot() {
    var stage = $("#potStage"), btn = $("#potBtn"), hint = $("#potHint"), result = $("#potResult");
    if (!stage || !btn || !hint || !result) return;
    var open = !!state.potOpen;
    stage.setAttribute("data-open", open ? "true" : "false");
    btn.setAttribute("aria-expanded", open ? "true" : "false");
    btn.setAttribute("aria-label", open ? "合上锅盖" : "掀开锅盖，看看这顿吃什么");
    hint.textContent = open ? "轻点小锅 · 合上锅盖" : "掀开锅盖";
    var tip = $("#potTip");
    if (tip) tip.textContent = "肚子饿了吗？点一下小锅，掀开盖子看看这顿吃什么";
    result.hidden = !open;
    paintPot();
    paintBrandCanvas();
    if (open) {
      renderPickerHead();
      renderPantryStrip();
      renderSuggestions();
    }
  }

  function renderAll() {
    renderStatus();
    renderMiniLinks();
    renderPot();
  }

  /* ---------------- 我的菜单 ---------------- */
  function renderSlotChips() {
    var box = $("#slotChips");
    if (!box) return;
    box.innerHTML = MEAL_ORDER.map(function (s) {
      var on = state.slotDraft.indexOf(s) !== -1;
      return '<button type="button" class="slot-chip' + (on ? " is-on" : "") + '" data-slot="' + s + '" aria-pressed="' + (on ? "true" : "false") + '">' + esc(MEALS[s].short) + "</button>";
    }).join("");
  }

  function renderMenu() {
    var list = $("#dishList"), count = $("#menuCount");
    if (!list) return;
    var editing = state.editDishId || null;
    var lbl = $("#dishFormLabel"), save = $("#saveDishBtn"), cancel = $("#cancelEditBtn");
    if (lbl) lbl.textContent = editing ? "改一下这道常吃的" : "加一道常吃的";
    if (save) save.textContent = editing ? "保存修改" : "加入菜单";
    if (cancel) cancel.hidden = !editing;
    renderSlotChips();
    if (count) count.textContent = state.dishes.length ? state.dishes.length + " 道" : "";
    var html = "";
    var ordered = state.dishes.slice().sort(function (a, b) { return parseTime(b.createdAt) - parseTime(a.createdAt); });
    if (!ordered.length) {
      html = '<p class="menu-empty">还没有常吃的菜。上面写一道，或者点下面先填几样示例。</p>';
    } else {
      ordered.forEach(function (d) {
        var fav = (state.settings.favs || []).indexOf(d.name) !== -1;
        html += '<div class="dish-row">' + glyphHtml(d);
        html += '<div class="dish-row-info"><div class="dish-row-name">' + esc(d.name) + '</div><div class="dish-row-slots">' + esc(slotText(d.slots) + (fav ? " · 心头好" : "")) + "</div></div>";
        html += '<div class="dish-row-actions"><button type="button" class="mini-btn" data-edit-dish="' + esc(d.id) + '">改</button>';
        html += '<button type="button" class="mini-btn' + (state.deleteArmId === d.id ? " is-danger" : "") + '" data-delete-dish="' + esc(d.id) + '">' + (state.deleteArmId === d.id ? "再点才删" : "删") + "</button></div>";
        html += "</div>";
      });
    }
    list.innerHTML = html;
    paintGlyphs(list);
    var note = $("#menuFootNote");
    if (note) note.textContent = "小菜本里还收着 " + DISH_LIB.length + " 道菜。没写进常吃的，小锅会翻出来标上「没试过」；合口味就收进来。";
    var demo = $("#demoFillBtn");
    if (demo) demo.hidden = state.dishes.length > 0;
  }

  function renderRecent() {
    var list = $("#recentList"), select = $("#logDishSelect"), btn = $("#manualLogBtn");
    if (!list) return;
    var logs = state.logs.slice().sort(function (a, b) { return parseTime(b.eatenAt) - parseTime(a.eatenAt); }).slice(0, 14);
    if (!logs.length) {
      list.innerHTML = '<p class="menu-empty">还没有吃过什么。选一顿开饭，或者下面补记一笔。</p>';
    } else {
      var html = "";
      logs.forEach(function (l) {
        html += '<div class="recent-row">' + glyphHtml({ name: l.dishName });
        html += '<div class="recent-info"><div class="recent-name">' + esc(l.dishName) + '</div><div class="recent-sub">' + esc(relativeDayLabel(l.mealDate) + " " + timeHHMM(l.eatenAt) + " · " + (MEALS[l.mealSlot] ? MEALS[l.mealSlot].label : "")) + "</div></div></div>";
      });
      list.innerHTML = html;
      paintGlyphs(list);
    }
    if (!select || !btn) return;
    var previous = select.value;
    if (!state.dishes.length) {
      select.innerHTML = '<option value="">先到菜单里添一道菜</option>';
      select.disabled = true;
      btn.disabled = true;
      return;
    }
    select.disabled = false;
    btn.disabled = false;
    var names = state.dishes.map(function (d) { return d.name; });
    var keep = names.indexOf(previous) !== -1 ? previous : names[0];
    select.innerHTML = names.map(function (n) { return '<option value="' + esc(n) + '">' + esc(n) + "</option>"; }).join("");
    select.value = keep;
  }

  function renderSlotPicker() {
    var box = $("#slotPickGrid");
    if (!box) return;
    var auto = state.slotAuto;
    var html = '<button type="button" class="slot-pick' + (auto ? " is-on" : "") + '" data-slot-pick="auto" aria-pressed="' + (auto ? "true" : "false") + '"><strong>跟着时间走</strong><span>现在：' + esc(MEALS[mealForDate(new Date())].short) + "</span></button>";
    MEAL_ORDER.forEach(function (s) {
      var on = !auto && activeSlot() === s;
      html += '<button type="button" class="slot-pick' + (on ? " is-on" : "") + '" data-slot-pick="' + s + '" aria-pressed="' + (on ? "true" : "false") + '"><strong>' + esc(MEALS[s].label) + "</strong><span>" + esc(MEALS[s].timeHint) + "</span></button>";
    });
    box.innerHTML = html;
  }

  function renderAvoid() {
    var box = $("#avoidChips"), custom = $("#avoidCustomList");
    if (box) {
      box.innerHTML = AVOID_OPTIONS.map(function (opt) {
        var on = (state.settings.restrictions || []).indexOf(opt.id) !== -1;
        return '<button type="button" class="avoid-chip' + (on ? " is-on" : "") + '" data-avoid="' + esc(opt.id) + '" aria-pressed="' + (on ? "true" : "false") + '">' + (on ? "✓ " : "") + esc(opt.label) + "</button>";
      }).join("");
    }
    if (custom) {
      var items = state.settings.customAvoid || [];
      custom.innerHTML = items.length
        ? items.map(function (name, i) { return '<span class="avoid-token">' + esc(name) + '<button type="button" data-remove-custom="' + i + '" aria-label="去掉 ' + esc(name) + '">×</button></span>'; }).join("")
        : '<span class="avoid-empty">还没自己加过别的。比如：芹菜、芒果、花生。</span>';
    }
    renderAvoidBadge();
  }

  function renderChosen(idea) {
    if (!idea) return;
    var glyph = $("#chosenGlyph");
    if (glyph) {
      var g = dishGroup({ name: idea.name });
      glyph.className = "dish-glyph g-" + g;
      glyph.innerHTML = '<canvas width="64" height="64" data-glyph="' + g + '" aria-hidden="true"></canvas>';
      paintGlyphs(glyph.parentNode || document);
    }
    var name = $("#chosenName"), sub = $("#chosenSub"), note = $("#chosenNote");
    if (name) name.textContent = idea.name;
    if (sub) sub.textContent = MEALS[activeSlot()].label + " · " + (idea.tags || []).join(" · ") + (idea.isNew ? " · 没试过" : "");
    if (note) {
      var bits = [];
      if (idea.reason) bits.push(idea.reason + "。");
      var parts = pantryParts(idea.fridge);
      if (parts.length) bits.push("小菜蓝里现成的是：" + parts.join("、") + "。");
      if (idea.isNew) bits.push("这道还没做过。吃完觉得合口味，记得收进常吃。");
      else bits.push("点「好，开饭」就记进最近吃过，下次小锅不会连着端同一道。");
      note.textContent = bits.join("");
    }
    showOverlay("chosenOverlay");
  }

  /* ------------------------------------------------------------------ *
   *  小菜蓝：把家里现成的食材放进来，推荐时优先用上
   * ------------------------------------------------------------------ */
  function pantryItemById(id) {
    var items = state.pantryItems || [];
    for (var i = 0; i < items.length; i++) if (String(items[i].id) === String(id)) return items[i];
    return null;
  }

  function renderPantry() {
    if (!$("#pantryTokens")) return;
    var items = state.pantryItems || [];
    var count = $("#pantryCount"), empty = $("#pantryEmpty"), hint = $("#pantryHint");
    if (count) count.textContent = items.length ? items.length + " 样" : "0 样";
    if (empty) empty.hidden = items.length > 0;
    var list = $("#pantryTokens");
    if (list) {
      list.innerHTML = items.map(function (it) {
        var flagLabel = esc(it.name) + (it.urgent ? "：取消先吃" : "：标为先吃");
        return '<div class="pantry-token' + (it.urgent ? " is-urgent" : "") + '">' +
          '<span class="pantry-token-name">' + esc(it.name) + "</span>" +
          '<button type="button" class="pantry-urgent-btn" data-pantry-urgent="' + esc(it.id) + '" aria-pressed="' + (it.urgent ? "true" : "false") + '" aria-label="' + flagLabel + '">先吃</button>' +
          '<button type="button" class="pantry-remove-btn" data-pantry-remove="' + esc(it.id) + '" aria-label="把' + esc(it.name) + '拿出小菜蓝">×</button>' +
          "</div>";
      }).join("");
    }
    var groups = $("#pantryChipGroups");
    if (groups) {
      groups.innerHTML = PANTRY_CHIP_GROUPS.map(function (g) {
        var html = '<div class="pantry-group tone-' + esc(g.tone || "") + '"><div class="pantry-group-title">' + esc(g.label) + '</div><div class="pantry-chip-list">';
        g.items.forEach(function (name) {
          var canon = canonPantry(name) || name;
          var on = items.some(function (it) { return it.canon === canon; });
          html += '<button type="button" class="pantry-chip' + (on ? " is-in" : "") + '" data-pantry-chip="' + esc(name) + '" aria-pressed="' + (on ? "true" : "false") + '">' + esc(name) + "</button>";
        });
        html += "</div></div>";
        return html;
      }).join("");
    }
    if (hint) {
      hint.textContent = items.length >= 60
        ? "小菜蓝已经装满 60 样了。先拿掉几样，再放新的进来。"
        : "可以一次写几样，用顿号、逗号或空格隔开。小菜蓝最多放 60 样，同名食材（比如番茄和西红柿）算一样；只存在你自己的浏览器里。";
    }
  }

  function pantryChanged() {
    renderPantry();
    renderMiniLinks();
    if (state.potOpen) { recomputePot(false); renderPot(); }
  }

  async function addPantryItem(raw, fromInput) {
    var name = String(raw == null ? "" : raw).replace(/\s+/g, " ").trim().slice(0, 20);
    if (!name) { toast("先写个食材名吧。"); return false; }
    var canon = canonPantry(name) || name;
    var same = null;
    (state.pantryItems || []).forEach(function (it) { if (it.canon === canon) same = it; });
    if (same) { toast("小菜蓝里已经有「" + same.name + "」了。"); return false; }
    if ((state.pantryItems || []).length >= 60) { toast("小菜蓝最多放 60 样，先拿掉几样吧。"); return false; }
    var previous = state.pantryItems.slice();
    var item = normalizePantryItem({
      id: "pantry_" + Date.now().toString(36) + Math.random().toString(36).slice(2, 7),
      name: name,
      urgent: false,
      addedAt: new Date().toISOString()
    });
    state.pantryItems.push(item);
    try {
      state.pantryItems = await savePantryRows(state.pantryItems);
      if (fromInput) { var input = $("#pantryCustomInput"); if (input) input.value = ""; }
      pantryChanged();
      toast("放进小菜蓝了：" + name + "。");
      return true;
    } catch (err) {
      state.pantryItems = previous;
      console.warn("[dinner] 保存小菜蓝失败", err);
      renderPantry();
      toast(String((err && err.message) || "没存上，再试一次。"));
      return false;
    }
  }

  async function removePantryItem(id) {
    var item = pantryItemById(id);
    if (!item) return;
    var previous = state.pantryItems.slice();
    state.pantryItems = state.pantryItems.filter(function (it) { return String(it.id) !== String(id); });
    try {
      state.pantryItems = await savePantryRows(state.pantryItems);
      pantryChanged();
      toast("拿出小菜蓝了：" + item.name + "。");
    } catch (err) {
      state.pantryItems = previous;
      console.warn("[dinner] 保存小菜蓝失败", err);
      renderPantry();
      toast(String((err && err.message) || "没存上，再试一次。"));
    }
  }

  async function togglePantryUrgent(id) {
    var item = pantryItemById(id);
    if (!item) return;
    var previous = state.pantryItems.slice();
    var next = !item.urgent;
    item.urgent = next;
    try {
      state.pantryItems = await savePantryRows(state.pantryItems);
      pantryChanged();
      toast(next ? item.name + " 标了先吃，小锅会先安排它。" : item.name + " 不用先吃了。");
    } catch (err) {
      state.pantryItems = previous;
      console.warn("[dinner] 保存小菜蓝失败", err);
      renderPantry();
      toast(String((err && err.message) || "没存上，再试一次。"));
    }
  }

  async function togglePantryChip(raw) {
    var canon = canonPantry(raw) || raw;
    var existing = null;
    (state.pantryItems || []).forEach(function (it) { if (it.canon === canon) existing = it; });
    if (existing) await removePantryItem(existing.id);
    else await addPantryItem(raw, false);
  }

  async function addCustomPantryFromInput() {
    var input = $("#pantryCustomInput");
    var raw = String(input ? input.value : "").trim();
    if (!raw) { toast("先写个食材名吧。"); if (input) input.focus(); return; }
    var parts = raw.split(/[，,、;；\s]+/).map(function (s) { return s.trim(); }).filter(Boolean).slice(0, 10);
    var added = [], skipped = [];
    for (var i = 0; i < parts.length; i++) {
      var name = parts[i].slice(0, 20);
      var canon = canonPantry(name) || name;
      var duplicate = (state.pantryItems || []).some(function (it) { return it.canon === canon; });
      if (duplicate) { skipped.push(name); continue; }
      if ((state.pantryItems || []).length >= 60) { skipped.push(name); break; }
      var previous = state.pantryItems.slice();
      var item = normalizePantryItem({
        id: "pantry_" + Date.now().toString(36) + Math.random().toString(36).slice(2, 7),
        name: name,
        urgent: false,
        addedAt: new Date().toISOString()
      });
      state.pantryItems.push(item);
      try {
        state.pantryItems = await savePantryRows(state.pantryItems);
        added.push(name);
      } catch (err) {
        state.pantryItems = previous;
        console.warn("[dinner] 保存小菜蓝失败", err);
        renderPantry();
        toast(String((err && err.message) || "没存上，再试一次。"));
        return;
      }
    }
    if (added.length && input) input.value = "";
    if (added.length) {
      pantryChanged();
      toast("放进小菜蓝了：" + added.join("、") + (skipped.length ? "（" + skipped.length + " 样没放进去）" : ""));
    } else {
      renderPantry();
      toast(skipped.length ? "小菜蓝里已经有「" + skipped[0] + "」了，或者已经装满 60 样。" : "没找到能放进去的食材。");
    }
  }

  function openPantryOverlay() {
    renderPantry();
    showOverlay("pantryOverlay");
  }

  /* ------------------------------------------------------------------ *
   *  推荐：开锅、合盖、换一批、只吃新菜
   * ------------------------------------------------------------------ */
  function recomputePot(resetRound) {
    if (resetRound) { state.round = 0; state.shown = {}; }
    var built = buildCandidates(activeSlot(), pickMode() === "explore" ? "explore" : "mix");
    state.modeNote = built.note || "";
    if (!built.pool.length) {
      state.suggestions = [];
    } else {
      computeSuggestions(built.pool, state.round);
    }
    renderPickerHead();
    renderPantryStrip();
    renderSuggestions();
  }

  function onContextChanged(forceFresh) {
    if (forceFresh) { state.round = 0; state.shown = {}; }
    renderStatus();
    renderMiniLinks();
    if (state.potOpen) recomputePot(false);
  }

  function togglePot() {
    state.potOpen = !state.potOpen;
    if (state.potOpen) {
      recomputePot(false);
      renderPot();
      var result = $("#potResult");
      if (result && result.scrollIntoView) {
        setTimeout(function () { try { result.scrollIntoView({ behavior: "smooth", block: "start" }); } catch (e) { /* 老内核忽略滚动参数 */ } }, 180);
      }
    } else {
      renderPot();
      var stage = $("#potStage");
      if (stage && stage.scrollIntoView) {
        setTimeout(function () { try { stage.scrollIntoView({ behavior: "smooth", block: "start" }); } catch (e) { /* 忽略 */ } }, 120);
      }
    }
  }

  function shufflePot() {
    state.round = (state.round || 0) + 1;
    recomputePot(false);
    paintPot();
  }

  function toggleExplore() {
    state.viewMode = state.viewMode === "explore" ? "fridge" : "explore";
    state.round = 0;
    state.shown = {};
    recomputePot(false);
    renderPot();
  }

  function pickIdea(id) {
    var idea = null;
    (state.suggestions || []).forEach(function (s) { if (String(s.id) === String(id)) idea = s; });
    if (!idea) return;
    state.chosen = idea;
    renderChosen(idea);
  }

  async function saveIdeaToMenu(id) {
    var idea = null;
    (state.suggestions || []).forEach(function (s) { if (String(s.id) === String(id)) idea = s; });
    if (!idea) return;
    if (state.dishes.some(function (d) { return d.name === idea.name; })) { toast("这道已经在小菜单里了。"); return; }
    var slots = MEAL_ORDER.filter(function (s) { return (idea.cand.slots || []).indexOf(s) !== -1; });
    if (!slots.length) slots = ["lunch", "dinner"];
    try {
      var created = await createRecord("dishes", { name: idea.name, slots: slots, createdAt: new Date().toISOString() });
      var nd = normalizeDish(created);
      if (nd) state.dishes.unshift(nd);
      toast("收进常吃了：" + idea.name);
      renderMiniLinks();
      renderMenu();
      recomputePot(false);
      renderPot();
    } catch (err) {
      console.warn("[dinner] 收进菜单失败", err);
      toast(String((err && err.message) || "没存上，再试一次。"));
    }
  }

  async function confirmChosen() {
    var idea = state.chosen;
    if (!idea) return;
    var now = new Date();
    var slot = activeSlot();
    try {
      var created = await createRecord("meal_logs", {
        dishId: idea.dishId || "",
        dishName: idea.name,
        mealSlot: slot,
        mealDate: dateKey(now),
        eatenAt: now.toISOString(),
        source: idea.source || "lib",
        candidateId: idea.id || ""
      });
      var log = normalizeLog(created);
      if (log) {
        state.logs.unshift(log);
        state.logs.sort(function (a, b) { return parseTime(b.eatenAt) - parseTime(a.eatenAt); });
      }
      closeOverlay("chosenOverlay");
      state.chosen = null;
      state.round = (state.round || 0) + 1;
      recomputePot(false);
      renderPot();
      renderMiniLinks();
      toast("记下了：" + idea.name + "。这顿就吃它。");
    } catch (err) {
      console.warn("[dinner] 记下这一顿失败", err);
      toast(String((err && err.message) || "没记上，再试一次。"));
    }
  }

  function changeMindFromChosen() {
    closeOverlay("chosenOverlay");
    state.chosen = null;
    state.round = (state.round || 0) + 1;
    recomputePot(false);
    renderPot();
  }

  /* ------------------------------------------------------------------ *
   *  我的菜单
   * ------------------------------------------------------------------ */
  function resetDeleteArm() {
    if (state.deleteTimer) clearTimeout(state.deleteTimer);
    state.deleteTimer = 0;
    state.deleteArmId = null;
  }

  function resetDishForm() {
    resetDeleteArm();
    state.editDishId = null;
    state.slotDraft = ["lunch", "dinner"];
    var input = $("#dishName");
    if (input) input.value = "";
    var hint = $("#dishFormHint");
    if (hint) hint.textContent = "";
  }

  function openMenuOverlay() {
    resetDishForm();
    renderMenu();
    showOverlay("menuOverlay");
  }

  function startEditDish(id) {
    var dish = findDishById(id);
    if (!dish) return;
    resetDeleteArm();
    state.editDishId = dish.id;
    state.slotDraft = (dish.slots || ["lunch", "dinner"]).slice();
    var input = $("#dishName");
    if (input) input.value = dish.name;
    renderMenu();
    if (input) {
      try { input.focus({ preventScroll: true }); } catch (e) { input.focus(); }
      if (input.scrollIntoView) {
        try { input.scrollIntoView({ behavior: "smooth", block: "center" }); } catch (e2) { /* 忽略 */ }
      }
    }
    var hint = $("#dishFormHint");
    if (hint) hint.textContent = "正在改「" + dish.name + "」。改完点「保存修改」。";
  }

  async function saveDishFromForm() {
    var input = $("#dishName");
    var name = String(input ? input.value : "").replace(/\s+/g, " ").trim().slice(0, 24);
    if (!name) { toast("先写个菜名吧。"); if (input) input.focus(); return; }
    var slots = MEAL_ORDER.filter(function (s) { return state.slotDraft.indexOf(s) !== -1; });
    if (!slots.length) { toast("至少选一顿能吃的。"); return; }
    var editing = state.editDishId ? findDishById(state.editDishId) : null;
    var duplicate = null;
    state.dishes.forEach(function (d) {
      if (d.name === name && (!editing || String(d.id) !== String(editing.id))) duplicate = d;
    });
    if (duplicate) { toast("常吃里已经有「" + name + "」了。"); return; }
    try {
      if (editing) {
        await updateRecord("dishes", editing.id, { name: name, slots: slots });
        state.dishes = state.dishes.map(function (d) {
          return String(d.id) === String(editing.id) ? normalizeDish(Object.assign({}, d, { name: name, slots: slots })) : d;
        });
        toast("改好了：" + name);
      } else {
        var created = await createRecord("dishes", { name: name, slots: slots.slice(), createdAt: new Date().toISOString() });
        var nd = normalizeDish(created);
        if (nd) state.dishes.unshift(nd);
        toast("收进菜单了：" + name);
      }
      state.shown = {};
      state.round = 0;
      resetDishForm();
      renderMenu();
      renderMiniLinks();
      renderStatus();
      if (state.potOpen) { recomputePot(false); renderPot(); }
    } catch (err) {
      console.warn("[dinner] 保存菜名失败", err);
      toast(String((err && err.message) || "没存上，再试一次。"));
    }
  }

  async function handleDeleteDish(id) {
    var dish = findDishById(id);
    if (!dish) return;
    if (state.deleteArmId !== id) {
      resetDeleteArm();
      state.deleteArmId = id;
      state.deleteTimer = setTimeout(function () { state.deleteArmId = null; state.deleteTimer = 0; renderMenu(); }, 2600);
      renderMenu();
      return;
    }
    try {
      await deleteRecord("dishes", id);
      state.dishes = state.dishes.filter(function (d) { return String(d.id) !== String(id); });
      resetDeleteArm();
      if (state.editDishId === id) resetDishForm();
      state.shown = {};
      state.round = 0;
      renderMenu();
      renderMiniLinks();
      renderStatus();
      if (state.potOpen) { recomputePot(false); renderPot(); }
      toast("从菜单里删掉了：" + dish.name);
    } catch (err) {
      console.warn("[dinner] 删除菜名失败", err);
      resetDeleteArm();
      renderMenu();
      toast(String((err && err.message) || "没删掉，再试一次。"));
    }
  }

  async function fillDemoMenu() {
    if (state.demoFilling) return;
    state.demoFilling = true;
    var btn = $("#demoFillBtn");
    if (btn) { btn.disabled = true; btn.textContent = "正在写示例菜单…"; }
    var added = 0;
    try {
      for (var i = 0; i < STARTER_DISHES.length; i++) {
        var s = STARTER_DISHES[i], exists = false;
        for (var j = 0; j < state.dishes.length; j++) if (state.dishes[j].name === s.name) exists = true;
        if (exists) continue;
        var created = await createRecord("dishes", { name: s.name, slots: s.slots.slice(), createdAt: new Date().toISOString() });
        var nd = normalizeDish(created);
        if (nd) { state.dishes.unshift(nd); added += 1; }
      }
      if (added) {
        state.shown = {};
        state.round = 0;
        toast("放好了 " + added + " 样示例，改成你常吃的就好。");
      } else {
        toast("示例里的菜已经在菜单里了。");
      }
    } catch (err) {
      console.warn("[dinner] 填示例失败", err);
      toast(String((err && err.message) || "示例没填上，再试一次。"));
    } finally {
      state.demoFilling = false;
      renderMenu();
      renderMiniLinks();
      renderStatus();
      if (state.potOpen) { recomputePot(false); renderPot(); }
    }
  }

  function handleSlotChip(slot) {
    if (!MEALS[slot]) return;
    var at = state.slotDraft.indexOf(slot);
    if (at === -1) state.slotDraft.push(slot);
    else state.slotDraft.splice(at, 1);
    state.slotDraft = MEAL_ORDER.filter(function (s) { return state.slotDraft.indexOf(s) !== -1; });
    renderSlotChips();
  }

  /* ------------------------------------------------------------------ *
   *  最近吃过
   * ------------------------------------------------------------------ */
  function openRecentOverlay() {
    renderRecent();
    showOverlay("recentOverlay");
  }

  async function addMealLogFromSelect() {
    var select = $("#logDishSelect");
    var name = select ? String(select.value || "") : "";
    var dish = null;
    state.dishes.forEach(function (d) { if (d.name === name) dish = d; });
    if (!dish) { toast("先到菜单里添一道菜。"); return; }
    var now = new Date();
    var slot = activeSlot();
    try {
      var created = await createRecord("meal_logs", {
        dishId: dish.id,
        dishName: dish.name,
        mealSlot: slot,
        mealDate: dateKey(now),
        eatenAt: now.toISOString(),
        source: "manual"
      });
      var log = normalizeLog(created);
      if (log) {
        state.logs.unshift(log);
        state.logs.sort(function (a, b) { return parseTime(b.eatenAt) - parseTime(a.eatenAt); });
      }
      renderRecent();
      state.shown = {};
      state.round = 0;
      renderMiniLinks();
      renderStatus();
      if (state.potOpen) { recomputePot(false); renderPot(); }
      toast("记下了：" + dish.name + " · " + MEALS[slot].short);
    } catch (err) {
      console.warn("[dinner] 补记一顿失败", err);
      toast(String((err && err.message) || "没记上，再试一次。"));
    }
  }

  /* ------------------------------------------------------------------ *
   *  哪一顿
   * ------------------------------------------------------------------ */
  function openSlotOverlay() {
    renderSlotPicker();
    showOverlay("slotOverlay");
  }

  async function chooseSlot(value) {
    var auto = value === "auto";
    if (!auto && !MEALS[value]) return;
    state.slotAuto = auto;
    state.manualSlot = auto ? "" : value;
    state.slotId = activeSlot();
    state.round = 0;
    state.shown = {};
    closeOverlay("slotOverlay");
    renderStatus();
    if (state.potOpen) { recomputePot(false); renderPot(); }
    try {
      await saveSettingsRecord({ slotAuto: auto, manualSlot: auto ? "" : value });
      toast(auto ? "这一顿跟着时间走了。" : "这一顿按「" + MEALS[value].short + "」来。");
    } catch (err) {
      console.warn("[dinner] 保存饭点失败", err);
      toast("选了，但没记到下次。");
    }
  }

  /* ------------------------------------------------------------------ *
   *  忌口
   * ------------------------------------------------------------------ */
  function openAvoidOverlay() {
    renderAvoid();
    showOverlay("avoidOverlay");
  }

  async function toggleAvoid(id) {
    var opt = AVOID_BY_ID[id];
    if (!opt) return;
    var next = (state.settings.restrictions || []).slice();
    var at = next.indexOf(id);
    var adding = at === -1;
    if (adding) next.push(id); else next.splice(at, 1);
    try {
      await saveSettingsRecord({ restrictions: next });
      renderAvoid();
      if (state.potOpen) { recomputePot(false); renderPot(); }
      toast(adding ? "忌口里加上了「" + opt.label + "」。" : "不再避开「" + opt.label + "」了。");
    } catch (err) {
      console.warn("[dinner] 保存忌口失败", err);
      toast(String((err && err.message) || "没存上，再试一次。"));
    }
  }

  async function addCustomAvoid() {
    var input = $("#avoidCustomInput");
    var raw = String(input ? input.value : "").trim();
    if (!raw) { toast("写个想避开的食材吧。"); if (input) input.focus(); return; }
    var parts = raw.split(/[，,、;；\s]+/);
    var next = (state.settings.customAvoid || []).slice();
    var added = [];
    parts.forEach(function (p) {
      p = String(p || "").trim().slice(0, 20);
      if (!p) return;
      if (next.indexOf(p) === -1 && next.length < 20) { next.push(p); added.push(p); }
    });
    if (!added.length) { toast("这些已经在忌口表里了，或者已经写满了。"); return; }
    try {
      await saveSettingsRecord({ customAvoid: next });
      if (input) input.value = "";
      renderAvoid();
      if (state.potOpen) { recomputePot(false); renderPot(); }
      toast("忌口里加上了：" + added.join("、"));
    } catch (err) {
      console.warn("[dinner] 保存自定义忌口失败", err);
      toast(String((err && err.message) || "没存上，再试一次。"));
    }
  }

  async function removeCustomAvoid(index) {
    var list = (state.settings.customAvoid || []).slice();
    if (index < 0 || index >= list.length) return;
    var removed = list[index];
    list.splice(index, 1);
    try {
      await saveSettingsRecord({ customAvoid: list });
      renderAvoid();
      if (state.potOpen) { recomputePot(false); renderPot(); }
      toast("不再避开「" + removed + "」了。");
    } catch (err) {
      console.warn("[dinner] 移除自定义忌口失败", err);
      toast(String((err && err.message) || "没存上，再试一次。"));
    }
  }

  /* ------------------------------------------------------------------ *
   *  事件
   * ------------------------------------------------------------------ */
  function closeTopOverlay() {
    var open = $$(".overlay.is-open");
    if (!open.length) return false;
    closeOverlay(open[open.length - 1].id);
    return true;
  }

  function bindEvents() {
    var potBtn = $("#potBtn");
    if (potBtn) potBtn.addEventListener("click", togglePot);
    var shuffle = $("#shuffleBtn");
    if (shuffle) shuffle.addEventListener("click", shufflePot);
    var explore = $("#exploreBtn");
    if (explore) explore.addEventListener("click", toggleExplore);
    var pantryStrip = $("#fridgeStrip");
    if (pantryStrip) pantryStrip.addEventListener("click", openPantryOverlay);
    var pantryLink = $("#pantryLink");
    if (pantryLink) pantryLink.addEventListener("click", openPantryOverlay);
    var pantryAdd = $("#pantryAddBtn");
    if (pantryAdd) pantryAdd.addEventListener("click", addCustomPantryFromInput);
    var pantryInput = $("#pantryCustomInput");
    if (pantryInput) pantryInput.addEventListener("keydown", function (e) { if (e.key === "Enter") { e.preventDefault(); addCustomPantryFromInput(); } });
    var avoidBtn = $("#avoidBtn");
    if (avoidBtn) avoidBtn.addEventListener("click", openAvoidOverlay);
    var mealPill = $("#mealPill");
    if (mealPill) mealPill.addEventListener("click", openSlotOverlay);
    var weatherBtn = $("#weatherBtn");
    if (weatherBtn) weatherBtn.addEventListener("click", openWeatherOverlay);
    var menuLink = $("#menuLink");
    if (menuLink) menuLink.addEventListener("click", openMenuOverlay);
    var recentLink = $("#recentLink");
    if (recentLink) recentLink.addEventListener("click", openRecentOverlay);
    var chosenOk = $("#chosenOkBtn");
    if (chosenOk) chosenOk.addEventListener("click", confirmChosen);
    var chosenAgain = $("#chosenAgainBtn");
    if (chosenAgain) chosenAgain.addEventListener("click", changeMindFromChosen);
    var saveDish = $("#saveDishBtn");
    if (saveDish) saveDish.addEventListener("click", saveDishFromForm);
    var cancelEdit = $("#cancelEditBtn");
    if (cancelEdit) cancelEdit.addEventListener("click", function () { resetDishForm(); renderMenu(); });
    var demoBtn = $("#demoFillBtn");
    if (demoBtn) demoBtn.addEventListener("click", fillDemoMenu);
    var manualLog = $("#manualLogBtn");
    if (manualLog) manualLog.addEventListener("click", addMealLogFromSelect);
    var avoidAdd = $("#avoidAddBtn");
    if (avoidAdd) avoidAdd.addEventListener("click", addCustomAvoid);
    var weatherGeo = $("#weatherGeoBtn");
    if (weatherGeo) weatherGeo.addEventListener("click", requestGeoWeather);
    var weatherCity = $("#weatherCityBtn");
    if (weatherCity) weatherCity.addEventListener("click", queryCityWeather);
    var cityInput = $("#weatherCityInput");
    if (cityInput) cityInput.addEventListener("keydown", function (e) { if (e.key === "Enter") { e.preventDefault(); queryCityWeather(); } });
    var dishInput = $("#dishName");
    if (dishInput) dishInput.addEventListener("keydown", function (e) { if (e.key === "Enter") { e.preventDefault(); saveDishFromForm(); } });
    var avoidInput = $("#avoidCustomInput");
    if (avoidInput) avoidInput.addEventListener("keydown", function (e) { if (e.key === "Enter") { e.preventDefault(); addCustomAvoid(); } });

    $$(".overlay").forEach(function (ov) {
      ov.addEventListener("click", function (e) { if (e.target === ov) closeOverlay(ov.id); });
    });
    $$("[data-close]").forEach(function (btn) {
      btn.addEventListener("click", function () { closeOverlay(btn.getAttribute("data-close")); });
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" || e.key === "Esc") { if (closeTopOverlay()) e.preventDefault(); }
    });

    document.addEventListener("click", function (e) {
      var target = e.target && e.target.closest ? e.target : null;
      if (!target) return;
      var el;
      if ((el = target.closest("[data-pick]"))) { pickIdea(el.getAttribute("data-pick")); return; }
      if ((el = target.closest("[data-save]"))) { saveIdeaToMenu(el.getAttribute("data-save")); return; }
      if ((el = target.closest("[data-edit-dish]"))) { startEditDish(el.getAttribute("data-edit-dish")); return; }
      if ((el = target.closest("[data-delete-dish]"))) { handleDeleteDish(el.getAttribute("data-delete-dish")); return; }
      if ((el = target.closest("[data-slot]"))) { handleSlotChip(el.getAttribute("data-slot")); return; }
      if ((el = target.closest("[data-manual-weather]"))) { setManualWeather(el.getAttribute("data-manual-weather")); return; }
      if ((el = target.closest("[data-slot-pick]"))) { chooseSlot(el.getAttribute("data-slot-pick")); return; }
      if ((el = target.closest("[data-avoid]"))) { toggleAvoid(el.getAttribute("data-avoid")); return; }
      if ((el = target.closest("[data-remove-custom]"))) { removeCustomAvoid(Number(el.getAttribute("data-remove-custom"))); return; }
      if ((el = target.closest("[data-pantry-remove]"))) { removePantryItem(el.getAttribute("data-pantry-remove")); return; }
      if ((el = target.closest("[data-pantry-urgent]"))) { togglePantryUrgent(el.getAttribute("data-pantry-urgent")); return; }
      if ((el = target.closest("[data-pantry-chip]"))) { togglePantryChip(el.getAttribute("data-pantry-chip")); return; }
    });
  }

  /* ------------------------------------------------------------------ *
   *  启动
   * ------------------------------------------------------------------ */
  var clockTimer = 0;
  function registerServiceWorker() {
    if (!("serviceWorker" in navigator)) return;
    if (!/^https?:$/.test(location.protocol)) return; // file:// 打开时浏览器不允许注册
    var go = function () {
      navigator.serviceWorker.register("./sw.js").catch(function (err) {
        console.warn("[dinner] 离线缓存没有注册（不影响在线使用）", err);
      });
    };
    if (document.readyState === "complete") go();
    else window.addEventListener("load", go, { once: true });
  }

  function startClock() {
    if (clockTimer) clearInterval(clockTimer);
    clockTimer = setInterval(function () {
      var key = todayKey();
      var changed = false;
      if (key !== state.dateStr) {
        state.dateStr = key;
        changed = true;
      }
      if (state.slotAuto) {
        var slot = mealForDate(new Date());
        if (slot !== state.slotId) { state.slotId = slot; changed = true; }
      }
      if (!changed) return;
      state.round = 0;
      state.shown = {};
      renderStatus();
      if (state.potOpen) recomputePot(false);
    }, 60000);
  }

  async function init() {
    bindEvents();
    renderMenu();
    renderRecent();
    renderSlotPicker();
    renderAvoid();
    renderPantry();
    renderAll();
    try {
      var results = await Promise.all([loadDishes(), loadLogs(), loadSettings(), loadPantryRows()]);
      state.dishes = results[0];
      state.logs = results[1];
      state.settings = results[2];
      state.pantryItems = results[3];
      state.slotAuto = state.settings.slotAuto !== false;
      state.manualSlot = state.settings.manualSlot || "";
      state.slotId = activeSlot();
      state.dateStr = todayKey();
      state.weather = state.settings.weatherCache ? normalizeWeather(state.settings.weatherCache) : null;
      state.shown = {};
      state.round = 0;
      state.viewMode = "fridge";
      state.loaded = true;
      renderMenu();
      renderRecent();
      renderSlotPicker();
      renderAvoid();
      renderPantry();
      renderAll();
    } catch (err) {
      console.warn("[dinner] 初始化读取失败", err);
      state.loaded = true;
      toast("数据没读全，先按空白菜单来。");
      renderAll();
    }
    startClock();
    maybeRefreshWeather();
    registerServiceWorker();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
