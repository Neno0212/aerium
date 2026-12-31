// Rows follow data/airfields.js. Airport information includes the two initial camera
// angles, the architectural caption, the travel note and the highlighted polygons.
// Photo records name the source. Only entries in imagePaths load a local image.
const AeriumCatalog = {
  "info": [
    [
      "CTS",
      "新千岁",
      "New Chitose",
      "日本 · 北海道",
      -63,
      33,
      "弧形候机厅",
      "国内线航站楼沿机坪绕出一道弧，连接楼从弧内横穿过去，接上西侧的国际线航站楼。",
      "像逛一座大商场。还有 Snow Miku 的店。",
      [
        "国内线",
        "国际线",
        "连接楼"
      ],
      [
        0,
        1,
        2
      ],
      "New Chitose Airport"
    ],
    [
      "HAM",
      "汉堡",
      "Hamburg",
      "德国 · 汉堡",
      62,
      44,
      "沿机坪排开的两座大厅",
      "一号和二号航站楼都贴着狭长的登机走廊。把视角抬高，可以看到交叉的两条跑道。",
      "最想找回的，是麦当劳那个视野很好的位置。",
      [
        "一号航站楼",
        "二号航站楼",
        "登机走廊"
      ],
      [
        1,
        2,
        0
      ],
      "Hamburg Airport"
    ],
    [
      "ORD",
      "芝加哥奥黑尔",
      "Chicago O’Hare",
      "美国 · 伊利诺伊州",
      -7,
      46,
      "从一条指廊到另一条",
      "B、C 两条指廊分开排列，旅客从地下通道往返。往东看，五号航站楼又自成一片。",
      "因为航班变动，每次都在这里过夜。累计停留超过 48 小时。",
      [
        "B 指廊",
        "C 指廊",
        "五号航站楼"
      ],
      [
        4,
        0,
        1
      ],
      "O'Hare International Airport"
    ],
    [
      "HND",
      "东京羽田",
      "Tokyo Haneda",
      "日本 · 东京都",
      1,
      34,
      "隔路相望",
      "一号与二号航站楼相对而立，三号航站楼位于更远的西南侧。跑道图的东南角是伸向东京湾的 D 跑道。",
      "每次都行色匆匆，还没来得及慢慢看看。",
      [
        "一号航站楼",
        "二号航站楼",
        "三号航站楼"
      ],
      [
        2,
        0,
        1
      ],
      "Tokyo International Airport"
    ],
    [
      "NRT",
      "东京成田",
      "Tokyo Narita",
      "日本 · 千叶县",
      -64,
      39,
      "两种登机路径",
      "从南向北看，一号航站楼伸出数条指廊，二号航站楼有独立的卫星楼，三号航站楼在更北面。",
      "又一次短暂停留。",
      [
        "一号航站楼",
        "二号主楼",
        "三号航站楼"
      ],
      [
        5,
        3,
        0
      ],
      "Narita International Airport"
    ],
    [
      "IST",
      "伊斯坦布尔",
      "Istanbul",
      "土耳其 · 伊斯坦布尔",
      11,
      35,
      "一座大厅向外伸展",
      "宽阔的中央大厅向几个方向伸出指廊。切到俯视图，可以看出登机口如何沿着建筑边缘展开。",
      "记忆里是大气与奢华。此处暂按 IST 收录。",
      [
        "主航站楼"
      ],
      [
        0
      ],
      "Istanbul Airport"
    ],
    [
      "ICN",
      "首尔仁川",
      "Incheon",
      "韩国 · 仁川",
      37,
      43,
      "两座航站楼之间",
      "从一号航站楼望向二号航站楼，中间还有一条狭长的独立登机楼。",
      "现代，明亮，像走进了一座商业中心。",
      [
        "第一航站楼",
        "登机楼",
        "第二航站楼"
      ],
      [
        0,
        1,
        2
      ],
      "Incheon International Airport"
    ],
    [
      "PVG",
      "上海浦东",
      "Shanghai Pudong",
      "中国 · 上海",
      -81,
      41,
      "主楼与卫星厅",
      "两座主航站楼南侧是相连的 S1 和 S2 卫星厅。从上往下看，整组建筑像一对展开的翅膀。",
      "比登机口记得更清楚的，是那段去机场的高速。",
      [
        "一号航站楼",
        "二号航站楼",
        "S1 卫星厅",
        "S2 卫星厅"
      ],
      [
        1,
        0,
        2,
        3
      ],
      "Shanghai Pudong International Airport"
    ],
    [
      "SHA",
      "上海虹桥",
      "Shanghai Hongqiao",
      "中国 · 上海",
      5,
      46,
      "跑道的两边",
      "西侧的二号航站楼与东侧的一号航站楼之间，隔着两条平行跑道。把两张图放在一起，楼与楼之间的留白就有了方向。",
      "每次上了去机场的高速，就知道和父母分别的时刻快到了。",
      [
        "一号航站楼",
        "二号航站楼"
      ],
      [
        1,
        0
      ],
      "Shanghai Hongqiao International Airport"
    ]
  ],
  "photos": [
    [
      [
        "机窗外的航站楼 · 2018",
        "New_Chitose_Airport_Terminal_from_the_airplane%3B_July_2018.jpg",
        "MIKI Yoshihito",
        "CC BY 2.0"
      ],
      [
        "大雪中的新千岁 · 2009",
        "Snowing_Shin-Chitose_Airport_20090220.JPG",
        "青子守歌",
        "CC BY-SA 3.0"
      ],
      [
        "新千岁旧影 · 2005",
        "New_Chitose_Airport.jpg",
        "Hykw-a4",
        "CC BY-SA 3.0"
      ]
    ],
    [
      [
        "一号航站楼大厅",
        "Interior_of_Hamburg_Airport_-_Terminal_1.jpg",
        "Thomas Dahlstrøm Nielsen",
        "CC BY-SA 4.0"
      ],
      [
        "二号航站楼",
        "HH-Airport_Terminal2_01.jpg",
        "Medvedev",
        "CC BY-SA 3.0"
      ],
      [
        "通往二号楼的车站",
        "Hamburg_Airport_(Flughafen)_Er%C3%B6ffnung.jpg",
        "Fmit",
        "CC BY-SA 3.0"
      ]
    ],
    [
      [
        "指廊全景",
        "Chicago_O%27Hare_concourses.jpg",
        "Sahmeditor",
        "公有领域标注"
      ],
      [
        "B 指廊",
        "Concourse_B,_Chicago_O%27Hare_airport.jpg",
        "Dllu",
        "CC BY-SA 4.0"
      ],
      [
        "三号航站楼",
        "American_Airlines_Terminal_3_at_O%27Hare_International_Airport.jpg",
        "S340",
        "公有领域标注"
      ]
    ],
    [
      [
        "一号航站楼",
        "HND_Terminal_1.jpg",
        "JobanLineE531 (TC411-507)",
        "CC BY-SA 3.0"
      ],
      [
        "二号航站楼",
        "HND_Airport_Terminal_2.jpg",
        "JobanLineE531 (TC411-507)",
        "CC BY-SA 3.0"
      ],
      [
        "三号航站楼",
        "Haneda-Airport-Terminal3---2025-06-15_044.jpg",
        "RuinDig/Yuki Uchida",
        "CC BY 4.0"
      ]
    ],
    [
      [
        "成田航拍",
        "An_aerial_view_of_Narita_International_Airport.jpg",
        "Marufish",
        "CC BY-SA 2.0"
      ],
      [
        "观景台",
        "Narita_International_Airport_Terminal_1_Observation_Deck_(13002336584).jpg",
        "William J Sisti",
        "CC BY-SA 2.0"
      ],
      [
        "一号航站楼的夜晚",
        "The_night_view_of_Tokyo_Narita_Airport_Terminal_1.JPG",
        "Nanashinodensyaku",
        "CC BY-SA 4.0"
      ]
    ],
    [
      [
        "伊斯坦布尔新机场 · 2019",
        "%C4%B0stanbul_Yeni_Havaliman%C4%B1_airport_Dec_2019.jpg",
        "Kulttuurinavigaattori",
        "CC BY-SA 4.0"
      ],
      [
        "机场实景",
        "Istanbul_Airport_(IST)_Turkey_(51863891833).jpg",
        "Sharon Hahn Darlin",
        "CC BY 2.0"
      ]
    ],
    [
      [
        "仁川机场 · 2012",
        "SEOUL_INCHEON_AIRPORT_SOUTH_KOREA_OCT_2012_(8643117346).jpg",
        "calflier001",
        "CC BY-SA 2.0"
      ],
      [
        "仁川机场 · 2025",
        "2025-10-14_17.32.53_Incheon_International_Airport.jpg",
        "Choikwangmo25",
        "CC0"
      ]
    ],
    [
      [
        "浦东机场 · 2024",
        "Shanghai_Pudong_Airport_2024_(cropped).jpg",
        "Yuezhi Huang",
        "CC BY-SA 4.0"
      ],
      [
        "驶出机场的磁悬浮列车",
        "A_maglev_train_coming_out,_Pudong_International_Airport,_Shanghai.jpg",
        "Alex Needham",
        "公有领域标注"
      ]
    ],
    [
      [
        "虹桥机场",
        "Shanghai_Hongqiao_International_Airport.jpg",
        "F3rn4nd0",
        "CC BY-SA 3.0"
      ]
    ]
  ],
  "sources": [
    "https://github.com/waterlly/waterlly.github.io/blob/d50f7c180df86756901c22e19f7e9346c8a3fc46/maps/airport-facilities/",
    "https://github.com/malte9799/orbis/blob/c1b1aa7c08110704e569920dbf1feee4d493af41/public/data/airports/",
    "https://github.com/nvkelso/natural-earth-vector/blob/ca96624a56bd078437bca8184e78163e5039ad19/geojson/"
  ],
  "shots": [
    [
      "wing",
      "ARRIVAL",
      "机翼下的雪",
      "沿着机翼望过去，雪地里立着一块小小的「4」。还没走出机舱，北海道的冬天已经到了窗边。",
      "Yang Zhang",
      "落地札幌新千岁机场",
      "https://github.com/AIboy996/AIboy996.GitHub.io/blob/203f9938cd83669ea2e87dbadb3711e27e5ac836/docs/Blog/2025/travel_to_japan2.md#L449-L454",
      "BY-NC-SA 4.0",
      "by-nc-sa/4.0",
      "按作者站点许可使用 · 仅限非商业用途"
    ],
    [
      "front",
      "INTERNATIONAL",
      "玻璃后的光",
      "车道尽头写着「国際線」。再往上看，玻璃后面一排银灰色的斜撑，把整片蓝天分成了细细的小格。",
      "Tennen-Gas",
      "New Chitose Airport 011.jpg",
      "https://commons.wikimedia.org/wiki/File:New_Chitose_Airport_011.jpg",
      "BY-SA 3.0",
      "by-sa/3.0",
      "仅链接来源 · 许可待复核"
    ],
    [
      "deck",
      "OBSERVATION DECK",
      "在屋顶等飞机",
      "沿着花盆走到栏杆边，一截蓝色的尾翼正好露出来。刚才还在机舱里向外看，现在轮到你看别人出发了。",
      "663highland",
      "Hokkaido New Chitose Airport05n4272.jpg",
      "https://commons.wikimedia.org/wiki/File:Hokkaido_New_Chitose_Airport05n4272.jpg",
      "BY 2.5",
      "by/2.5",
      "仅链接来源 · 许可待复核"
    ],
    [
      "station",
      "JR  ·  B1F",
      "到站，也是出发",
      "头顶亮着「新千歳空港駅」。有人拖着箱子赶去札幌，有人刚刷卡出站，正要上楼去逛那座像商场一样的大厅。",
      "AlphaBetaGamma",
      "Shin-Chitose-Airport-Station-2025.jpg",
      "https://commons.wikimedia.org/wiki/File:Shin-Chitose-Airport-Station-2025.jpg",
      "BY 4.0",
      "by/4.0",
      "仅链接来源 · 许可待复核"
    ],
    [
      "choco",
      "SMILE ROAD  ·  3F",
      "连廊里的巧克力",
      "玻璃那头，工厂的灯泛着蓝光。转过身，墙面变成了一整板巧克力。原本只想穿过连廊，走到这里却忍不住停了下来。",
      "663highland",
      "130725_New_Chitose_Airport_Hokkaido_Japan08s5.jpg",
      "https://commons.wikimedia.org/wiki/File:130725_New_Chitose_Airport_Hokkaido_Japan08s5.jpg",
      "BY 2.5",
      "by/2.5",
      "仅链接来源 · 许可待复核"
    ]
  ],
  "imagePaths": {
    "wing": "assets/cts/wing.webp"
  }
}
