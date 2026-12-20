export interface GdutTextbookHolding {
  id: string;
  bookTitle: string;
  authors: string;
  gdutStatus: string;
  callNumbers: string;
  campusLocation: string;
  ebookStatus: string;
  openAccessDocId: string;
  openAccessLabel: string;
}

export const GDUT_HOLDINGS_NOTE =
  '经广东工业大学图书馆馆藏目录 opac.gdut.edu.cn、超星汇雅登录后 sslibrary.com、读秀、SpringerLink 与剑桥理工电子教材平台 itextbook.cn 逐册核查：超星汇雅目前不含以下七本控制与机器人经典原版电子书全文，其中五本广工图书馆备有纸质馆藏，一本备有已购正版在线阅览；同时站内已合法收录七份由作者或高校官方公开的权威开源教材与讲义 T01 至 T07，点击右侧编号可直接在浏览器解密阅读。';

export const GDUT_TEXTBOOK_HOLDINGS: GdutTextbookHolding[] = [
  {
    id: 'gdut-1',
    bookTitle: 'Nonlinear Systems',
    authors: 'Hassan K. Khalil',
    gdutStatus: '广工纸质馆藏在馆',
    callNumbers: 'TP271/K45, TP271/K45#1, TP271/33, TP271/H11-3, TP271/36, TP271/H11',
    campusLocation: '大学城外文书库 / 自然科学借阅室 / 东风路 / 揭阳',
    ebookStatus: '超星汇雅无全文，站内由 Sontag 数学控制与 ISS 讲义提供开源对应',
    openAccessDocId: 'T02',
    openAccessLabel: '打开 T02 数学控制理论',
  },
  {
    id: 'gdut-2',
    bookTitle: 'Applied Nonlinear Control',
    authors: 'Jean-Jacques E. Slotine, Weiping Li',
    gdutStatus: '广工纸质馆藏在馆',
    callNumbers: 'TP273/S634, TP273/0001 英文影印版, TP273/S81 中文版 12 册',
    campusLocation: '大学城 / 东风路校区',
    ebookStatus: '超星汇雅无全文，站内已收录 Slotine 团队官方开源收缩理论权威教程 T05',
    openAccessDocId: 'T05',
    openAccessLabel: '打开 T05 Slotine 收缩教程',
  },
  {
    id: 'gdut-3',
    bookTitle: 'System Identification: Theory for the User',
    authors: 'Lennart Ljung',
    gdutStatus: '广工纸质馆藏在馆',
    callNumbers: 'N94/L789 第 2 版共 5 册',
    campusLocation: '大学城自然科学借阅室 / 物理学院资料室',
    ebookStatus: '超星汇雅无全文，站内已收录 Ljung 合著深度网络系统辨识权威开源综述 T07',
    openAccessDocId: 'T07',
    openAccessLabel: '打开 T07 Ljung 辨识综述',
  },
  {
    id: 'gdut-4',
    bookTitle: 'Modern Robotics: Mechanics, Planning, and Control',
    authors: 'Kevin M. Lynch, Frank C. Park',
    gdutStatus: '广工纸质馆藏 + 已购正版电子教材',
    callNumbers: 'TP24/1, TP24/L62',
    campusLocation: '大学城校区 + 剑桥理工电子教材平台 itextbook.cn 已购在线阅览',
    ebookStatus: 'itextbook.cn 专有在线阅览器可用，站内已收录 Caltech 官方开源机器人操作数学导论 T04',
    openAccessDocId: 'T04',
    openAccessLabel: '打开 T04 Caltech 机器人导论',
  },
  {
    id: 'gdut-5',
    bookTitle: 'Robotics: Modelling, Planning and Control',
    authors: 'Bruno Siciliano, Lorenzo Sciavicco, Luigi Villani, Giuseppe Oriolo',
    gdutStatus: '广工纸质馆藏在馆',
    callNumbers: 'TP24/28, TP24/X15',
    campusLocation: '大学城 / 揭阳校区',
    ebookStatus: '超星汇雅无全文，站内由 Caltech 机器人操作数学导论 T04 覆盖刚体惯量与牛顿-欧拉基础',
    openAccessDocId: 'T04',
    openAccessLabel: '打开 T04 Caltech 机器人导论',
  },
  {
    id: 'gdut-6',
    bookTitle: 'Small Unmanned Aircraft: Theory and Practice',
    authors: 'Randal W. Beard, Timothy W. McLain',
    gdutStatus: '广工纸质馆藏在馆',
    callNumbers: 'V279/B56',
    campusLocation: '大学城自然科学借阅室 / 样本书库',
    ebookStatus: '超星汇雅无全文，站内由 T04 刚体动力学与 T06 数值最优控制覆盖相关推导',
    openAccessDocId: 'T06',
    openAccessLabel: '打开 T06 数值最优控制',
  },
  {
    id: 'gdut-7',
    bookTitle: 'Model Predictive Control: Theory, Computation, and Design / Mathematical Control Theory',
    authors: 'J. B. Rawlings, D. Q. Mayne, M. Diehl / Eduardo D. Sontag',
    gdutStatus: '作者高校官方正版全本开源',
    callNumbers: '广工纸质未藏，官方公开免费 PDF 已合规收录入库',
    campusLocation: 'UCSB 官方发布 T01 + SontagLab 官方发布 T02/T03 + 弗莱堡大学 T06',
    ebookStatus: '站内已完整加密收录 T01 821 页、T02 544 页、T03 58 页、T06 281 页全文可直读',
    openAccessDocId: 'T01',
    openAccessLabel: '打开 T01 MPC 经典全本',
  },
];
