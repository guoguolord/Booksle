export interface Book {
  id: string;
  title: string;
  author: string;
  publisher?: string;
  tags: string[];
  summary?: string;
  category: string; // '文学' | '艺术' | '历史' | '经管' | '其他' etc.
  locations: string[]; // e.g. ['芜湖', '南京']
  status: 'unread' | 'reading' | 'read';
  progress?: number; // 0 to 100, only relevant if reading
  purchaseDate?: string;
  purchasePlatform?: string;
  coverImage: string;
}

export interface WishlistBook {
  id: string;
  title: string;
  author: string;
  publisher?: string;
  description?: string;
  wishDate: string;
  coverImage: string;
}

export interface StorageLocation {
  id: string;
  name: string;
  icon: 'home_pin' | 'apartment' | 'school' | 'book_drawer' | 'location_on';
  bookCount: number;
}

// Preset images from HTML file
export const COVERS = {
  walden: 'https://lh3.googleusercontent.com/aida-public/AB6AXuA3laTrGZpDgwkRKPJulNpc5uPllelY_A1ao3HRFiHOncpyK7ZBGePDIzZSwrCHTZSsBfjV-8LNywzw4DMpsmPUHDmIyUt4tEN4E4uBlUxgAKZhFYul1OTbiLXwN9ODd6ovEw-jScsFS_N9v_kQMwfCBtNWRJeliYdOdDgRH18XHGgVkMoigoVfAGU3VLIy3tdQTVyOr6Qn1uOEWJfCW2eNuQMQcx3ZHfBFxMdTEn0UBIaI6rl9cWsrDDInHRNB5Ao9G5aZKdwI',
  meditations: 'https://lh3.googleusercontent.com/aida-public/AB6AXuDW3fVhqfiHWzHgt8DAY-h8JIQrcLUiVYc6qESCNNbX8jSJZMzmCWgjdQjKEe-ALOn5lwqWT5xfPKysn6REtsyQlJvl6V-YVKLNedUvGbbBYVOAIADeUV5vmbvSPv4dgFzllq8wFFTMUHnWv9uhN_SbuYioTRM4VW8-4ge-mi5kEjBd3KibvQNgjOE_MF9pquWIn7b_cYKq3O8U2rsgbstHf7Feqd_9ikePOEYYhKy7srFi5-QrrsugBf8CUg7bj7xR5AwxqQRQ',
  sapiens: 'https://lh3.googleusercontent.com/aida-public/AB6AXuAL34H5SFGAbOnaltlv1EFwnbuL5VRyLcqcOxGmvXIO03DJ8EyRHqGO5uFs61_tq2TpKCYKh9B9FMICGOUwOGd2F24TkXv9wUQmqYR_vy57sGYJZv376N5DuVtkRvihZyxK0IZi_dJVKKlLpOqh76UHWphcm_8GH3BTvjqucEQqOQTkzD6LeL_Zgnv6IEB_TbBhR9n3n6QOXnp1FwTIpqi71tbT0UZRWfeEl9yNudobdLi0kQPZz8Mac9wOVi1-aM5PGXTdz-qy',
  beingAndTime: 'https://lh3.googleusercontent.com/aida-public/AB6AXuCXzF3cUaVTEgmUlNOgju1RVkldnu2Y9uWlZDCpJMN_vIyZDkulRfDpggCr7xCkGLoTGXmiO2zzVLm6BDLVVE5usI5Hu7jj9ecUQebE0KLI7DwExTzZRR28o-Q1nKRQm6aygZ6a4Wp1ZPA3uJtvAsy-F1Xax8TR85N4KiwC27-gQm7rDvHavjkJq2ft9wUP8UkDnVizZJWERf_13fbQls2Y_pqTOn1DASgePZEJI9u9ynJStrnjh6ja_dcBdc5PwAIip-u8vrbZ',
  stranger: 'https://lh3.googleusercontent.com/aida-public/AB6AXuCe2lrudRceeCW2-WVLcKsNOHURnW-PQAZxgbcyW6ZXRESuvMB2fPxZtBGrEdT85p9T4AYNFOrcoDzUunYpD3PDC4vRUF4wGlr0vaO_2BImAm_ZTEcN_6BDygmqnnwZq0sQx37c1q9LqgNWhZHbQQuv8Rn868cOIluXjzNQxsbAwapoduzI9679kp9FDBbTaZDWhflObYkoy72JjmmLzqNBS4_CZQsXuU7GHk8PschsLBTZkRyM56MVBq9ocw9v7RolGf0OCRFm',
  orderOfTime: 'https://lh3.googleusercontent.com/aida-public/AB6AXuA3laTrGZpDgwkRKPJulNpc5uPllelY_A1ao3HRFiHOncpyK7ZBGePDIzZSwrCHTZSsBfjV-8LNywzw4DMpsmPUHDmIyUt4tEN4E4uBlUxgAKZhFYul1OTbiLXwN9ODd6ovEw-jScsFS_N9v_kQMwfCBtNWRJeliYdOdDgRH18XHGgVkMoigoVfAGU3VLIy3tdQTVyOr6Qn1uOEWJfCW2eNuQMQcx3ZHfBFxMdTEn0UBIaI6rl9cWsrDDInHRNB5Ao9G5aZKdwI',
  giftOfTime: 'https://lh3.googleusercontent.com/aida-public/AB6AXuCk0ZppRTlD_2EvWzs_PNg9fh6IFtjpC7exA8nvYIxxWfm-GSfqb7edfCOoSc7SWwtFUUmKhnP2NIvVTyiqNEw_S1qkyPYJ6FYZYgkrxaIjWfSGZco-qGJonqAUWUqQg4rW_Cwtn8ONFw2xuheI45TO4_mXIp9cr3cfYzaJx_ZZFGXMTA33W1IGk5gCqxz-qwjoke78X-C6BMowAK-3e7q3-b5PtTFiMxzIzYxmyuLsA8rlg6WItD2EEV0S3LOqnVgsLzEQGG_c',
  powerOfReading: 'https://lh3.googleusercontent.com/aida-public/AB6AXuCP0OC_4umSOG-rbcuMhlC-g86c0U_tAp1vgDopydB17OT_-ICO_9j3VF_aPRaRrfE-z0Cy2xM6LkxrVV1nSt7zvp-jPcSCCUxMth8oo3VP2BIJLqoBMVxdaS5Ck_D0DQB20fOcN4WlbXhxnibzWw2OClFzQoY83LK1wJJncWL4YYk7WAf86auFK9LKe5TXHD785U0AuOAzo5zDbi9H3VnhKFjS0oAxGWj4DaB6saZnWG_IjxBD_3GojtHoxu5Z4dL9KXvRj-kq',
  zenMotorcycle: 'https://lh3.googleusercontent.com/aida-public/AB6AXuAWpJefbsLL_NmmIDtotw_79fjqO4NQlvehE1j6Eub6kOlenvWfJyuKV5atdGYJwzBc3RuYXCN5lW4mlC0QNj1XgA9V--5Q3KkIT-wJv1Gc_q1v336opzmAzNSxPUY4M-HdXAJQXdoVNxHzMFn0hD0MuehjOGm3EhMg5KRm5oj0y-rY8DejbY3VJ9ci_zLehHn_3tEJl9CQjWHcJe_B5F-i-vjtEI-vx2nkQ44SBDGVUxofF5yyVhinwTUXp6e59T-Wwv_p2OkL',
  waldenWithLeaves: 'https://lh3.googleusercontent.com/aida-public/AB6AXuCPBSeE7VsjRWg75njHB5GpGb7eiuiJzVJo7bJYaZvdDZEgR230jHS0qVjRE0HmOxhjyOcgBD6C1hM4C0tpifxXw0RKXVyLYrJ2zr2OpR_bZeUfLiQt2iImalwsvox99d8c0td6iijNjFEtGt-2XkVanw1HBnzZgvEZSVJ_u8lnEMms6Ec5l_CNyP52BJwWuconOkegEY4sGaB0Hg_obeycTKyEGbJUsUvnh6opcKhp_tLI4PYE0E84a2BegF_NaQ_rj2tkhNWy',
  libraryDeco: 'https://lh3.googleusercontent.com/aida-public/AB6AXuBIbadzko4w1UGd9LxVABMCKiTEkHL1-RIraweBEEi-e9dlCbDqeRshLmlUdQXoBP7w1-ldRXgAQo0Pm-TYQnQCj5wzCF-VDaXfEzt8cMgmoBoD7TKHF-kxswEX6m23SeuxFibrrzZu6y1OBhbZWkOdyXR0F3dXqvGNKbfw6eQo0k3tqnYc7GFivamj22qZrLI083nHj5sEnD_t3FxSwDhDfh15gQEW3qej9dlTwNp7QZK5se_n8ayo5fiA8QTnMOY9PgQmifUy'
};

export const INITIAL_BOOKS: Book[] = [
  {
    id: 'book-1',
    title: '瓦尔登湖',
    author: '亨利·戴维·梭罗',
    publisher: '译林出版社',
    tags: ['经典', '散文', '哲学'],
    summary: '《瓦尔登湖》是美国作家亨利·戴维·梭罗独居瓦尔登湖畔的心得记录。描绘了他两年两月又两天遗世独立的心路历程，弘扬人与自然的和谐，是一部倡导返璞归真的生活哲学杰作。',
    category: '文学',
    locations: ['芜湖'],
    status: 'reading',
    progress: 65,
    purchaseDate: '2023-10-15',
    purchasePlatform: '京东 (JD.com)',
    coverImage: COVERS.walden
  },
  {
    id: 'book-2',
    title: '沉思录',
    author: '马可·奥勒留',
    publisher: '中央编译出版社',
    tags: ['经典', '哲学'],
    summary: '古罗马唯一一位哲学家皇帝马可·奥勒留的灵魂独白。全书叙述了斯多葛学派的理性思考、对死亡与生命的坦然态度，是西方历史上最伟大的哲学思想日记。',
    category: '其他',
    locations: ['芜湖'],
    status: 'read',
    purchaseDate: '2023-01-20',
    purchasePlatform: '当当网',
    coverImage: COVERS.meditations
  },
  {
    id: 'book-3',
    title: '人类简史',
    author: '尤瓦尔·赫拉利',
    publisher: '中信出版社',
    tags: ['历史', '科普'],
    summary: '从十万年前有生命迹象开始，到21世纪的大历史跨越。尤瓦尔·赫拉利以宏大的视角阐释人类如何通过想象力、认知革命、农业革命和科学革命统治地球。',
    category: '历史',
    locations: ['南京'],
    status: 'read',
    purchaseDate: '2023-04-12',
    purchasePlatform: '天猫图书',
    coverImage: COVERS.sapiens
  },
  {
    id: 'book-4',
    title: '存在与时间',
    author: '海德格尔',
    publisher: '生活·读书·新知三联书店',
    tags: ['哲学', '经典'],
    summary: '海德格尔生存论现象学的代表作，通过对“此在”的本源性分析重新唤醒关于“存在”意义的探寻，深刻地重塑了20世纪现代存在主义哲学的走向。',
    category: '其他',
    locations: ['南京'],
    status: 'unread',
    purchaseDate: '2023-08-05',
    purchasePlatform: '实体书店',
    coverImage: COVERS.beingAndTime
  },
  {
    id: 'book-5',
    title: '局外人',
    author: '阿尔贝·加缪',
    publisher: '上海译文出版社',
    tags: ['文学', '存在主义'],
    summary: '加缪的划时代代表作。默尔索对母亲的去世、爱情与司法审判表现出冷漠与局外人的姿态，揭露这个荒诞世界的内核，谱写了一曲荒诞英雄的叛逆赞歌。',
    category: '文学',
    locations: ['芜湖', '南京'],
    status: 'read',
    purchaseDate: '2023-06-30',
    purchasePlatform: '拼多多',
    coverImage: COVERS.stranger
  }
];

export const INITIAL_WISHLIST: WishlistBook[] = [
  {
    id: 'wish-1',
    title: '时间的礼物',
    author: '弗雷德里克·巴克曼',
    publisher: '四川文艺出版社',
    description: '关于勇气、牺牲和那场夺走一切却又赋予一切的爱。讲述了在生命即将走到尽头时，一个关于用时间交换的故事。',
    wishDate: '2023-10-25',
    coverImage: COVERS.giftOfTime
  },
  {
    id: 'wish-2',
    title: '阅读的力量',
    author: '斯蒂芬·克拉生',
    publisher: '北京联合出版公司',
    description: '探讨自由阅读如何塑造大脑、语言与人生的科学指南。本书为推动少儿和成人自由自主阅读提供了非常扎实的实证材料和理论依据。',
    wishDate: '2023-10-22',
    coverImage: COVERS.powerOfReading
  },
  {
    id: 'wish-3',
    title: '禅与摩托车维修艺术',
    author: '罗伯特·M.波西格',
    publisher: '重庆出版社',
    description: '一段跨越美国大陆的旅程，一次对生命真理的终极哲学探究。用摩托车维修的技艺象征理性与感性、古典与浪漫的完美融合。',
    wishDate: '2023-10-18',
    coverImage: COVERS.zenMotorcycle
  },
  {
    id: 'wish-4',
    title: '瓦尔登湖',
    author: '亨利·戴维·梭罗',
    publisher: '译林出版社',
    description: '回归自然，简化生活，在静谧的湖畔寻找人类精神的家园。这是精装绘本版的全新温和译本。',
    wishDate: '2023-10-15',
    coverImage: COVERS.waldenWithLeaves
  }
];

export const INITIAL_LOCATIONS: StorageLocation[] = [
  {
    id: 'loc-1',
    name: '芜湖',
    icon: 'home_pin',
    bookCount: 128
  },
  {
    id: 'loc-2',
    name: '南京',
    icon: 'apartment',
    bookCount: 45
  }
];

export const CATEGORIES = ['文学', '艺术', '历史', '经管', '物理学', '科普', '哲学', '其他'];
export const PLATFORMS = ['京东 (JD.com)', '淘宝 (Taobao)', '当当网', '天猫图书', '拼多多', '实体书店', '自营网站', '其他'];
