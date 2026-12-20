export interface PdfCatalogDoc {
  id: string;
  code: string;
  group: 'manuscripts' | 'textbooks' | 'refs';
  subGroup: string;
  shortTitle: string;
  title: string;
  authorOrMeta: string;
  pages: number;
  sizeMb: number;
  pdfUrl: string;
}

export const PDF_CATALOG: PdfCatalogDoc[] = [
  {
    "id": "P01",
    "code": "P01",
    "group": "manuscripts",
    "subGroup": "四篇初稿主论文",
    "shortTitle": "三速率统一双臂空中操作 T-RO 旗舰稿",
    "title": "Contractive Non-Markovian Continual Learning for Safe Agile Dual-Arm Aerial Manipulation",
    "authorOrMeta": "Direction AB | IEEE T-RO 旗舰定稿 (16p)",
    "pages": 16,
    "sizeMb": 5.09,
    "pdfUrl": "./docs-enc/papers/P01.pdf.enc"
  },
  {
    "id": "P02",
    "code": "P02",
    "group": "manuscripts",
    "subGroup": "四篇初稿主论文",
    "shortTitle": "收缩潜记忆可微仿真与 PG-SAPG 主稿",
    "title": "Contractive Latent-Memory Differentiable Simulation for Non-Markovian Continual On-the-Fly Adaptation in Multirotor UAVs",
    "authorOrMeta": "Direction A | IEEE T-RO / RA-L 定稿 (15p)",
    "pages": 15,
    "sizeMb": 4.14,
    "pdfUrl": "./docs-enc/papers/P02.pdf.enc"
  },
  {
    "id": "P03",
    "code": "P03",
    "group": "manuscripts",
    "subGroup": "四篇初稿主论文",
    "shortTitle": "双臂双速率耦合控制与延迟补偿 WB-INDI 主稿",
    "title": "Unified Dual-Rate Continual Coupling Control for Dual-Arm Aerial Manipulators: Passivity-Regularized Online NMPC and Delay-Compensated Whole-Body INDI",
    "authorOrMeta": "Direction B | IEEE T-RO / T-MECH 定稿 (15p)",
    "pages": 15,
    "sizeMb": 4.02,
    "pdfUrl": "./docs-enc/papers/P03.pdf.enc"
  },
  {
    "id": "P04",
    "code": "P04",
    "group": "manuscripts",
    "subGroup": "四篇初稿主论文",
    "shortTitle": "正交残差解耦多旋翼灰箱动力学辨识初稿",
    "title": "Grey-Box Dynamics Identification for Multirotor UAVs with Orthogonal Residual Learning for Physical Parameter Decoupling",
    "authorOrMeta": "Grey-Box SysID | IEEE RA-L / T-CST 基础初稿 (9p)",
    "pages": 9,
    "sizeMb": 0.44,
    "pdfUrl": "./docs-enc/papers/P04.pdf.enc"
  },
  {
    "id": "T01",
    "code": "T01",
    "group": "textbooks",
    "subGroup": "权威开源教材与课程讲义",
    "shortTitle": "Rawlings-Mayne-Diehl MPC 经典教材第 2 版",
    "title": "Model Predictive Control: Theory, Computation, and Design (2nd Ed., 7th Printing)",
    "authorOrMeta": "J. B. Rawlings, D. Q. Mayne, M. Diehl | UCSB 官方正版免费教材",
    "pages": 821,
    "sizeMb": 4.42,
    "pdfUrl": "./docs-enc/papers/T01.pdf.enc"
  },
  {
    "id": "T02",
    "code": "T02",
    "group": "textbooks",
    "subGroup": "权威开源教材与课程讲义",
    "shortTitle": "Sontag 数学控制理论第 2 版",
    "title": "Mathematical Control Theory: Deterministic Finite Dimensional Systems (2nd Ed.)",
    "authorOrMeta": "Eduardo D. Sontag | Springer / 作者官方公开完整版",
    "pages": 544,
    "sizeMb": 2.37,
    "pdfUrl": "./docs-enc/papers/T02.pdf.enc"
  },
  {
    "id": "T03",
    "code": "T03",
    "group": "textbooks",
    "subGroup": "权威开源教材与课程讲义",
    "shortTitle": "Sontag 输入到状态稳定性 ISS 专题讲义",
    "title": "Input to State Stability: Basic Concepts and Results",
    "authorOrMeta": "Eduardo D. Sontag | CIME 经典讲义官方公开版",
    "pages": 58,
    "sizeMb": 1.22,
    "pdfUrl": "./docs-enc/papers/T03.pdf.enc"
  },
  {
    "id": "T04",
    "code": "T04",
    "group": "textbooks",
    "subGroup": "权威开源教材与课程讲义",
    "shortTitle": "Murray-Li-Sastry 机器人操作数学导论",
    "title": "A Mathematical Introduction to Robotic Manipulation",
    "authorOrMeta": "R. M. Murray, Z. Li, S. S. Sastry | Caltech 官方公开完整版",
    "pages": 474,
    "sizeMb": 2.67,
    "pdfUrl": "./docs-enc/papers/T04.pdf.enc"
  },
  {
    "id": "T05",
    "code": "T05",
    "group": "textbooks",
    "subGroup": "权威开源教材与课程讲义",
    "shortTitle": "Slotine 收缩理论与学习控制权威教程",
    "title": "Contraction Theory for Nonlinear Stability Analysis and Learning-Based Control: A Tutorial Overview",
    "authorOrMeta": "H. Tsukamoto, S.-J. Chung, J.-J. E. Slotine | Annual Reviews in Control / arXiv:2110.00675",
    "pages": 104,
    "sizeMb": 2.65,
    "pdfUrl": "./docs-enc/papers/T05.pdf.enc"
  },
  {
    "id": "T06",
    "code": "T06",
    "group": "textbooks",
    "subGroup": "权威开源教材与课程讲义",
    "shortTitle": "Diehl-Gros 数值最优控制与 CasADi 讲义",
    "title": "Numerical Optimal Control (Course Script)",
    "authorOrMeta": "Moritz Diehl, Sébastien Gros | 弗莱堡大学官方公开课程讲义",
    "pages": 281,
    "sizeMb": 3.21,
    "pdfUrl": "./docs-enc/papers/T06.pdf.enc"
  },
  {
    "id": "T07",
    "code": "T07",
    "group": "textbooks",
    "subGroup": "权威开源教材与课程讲义",
    "shortTitle": "Ljung 深度网络系统辨识权威综述讲义",
    "title": "Deep Networks for System Identification: A Survey",
    "authorOrMeta": "G. Pillonetto, A. Aravkin, D. Gedon, L. Ljung, A. H. Ribeiro, T. B. Schön | arXiv:2301.12832",
    "pages": 45,
    "sizeMb": 3.88,
    "pdfUrl": "./docs-enc/papers/T07.pdf.enc"
  },
  {
    "id": "R01",
    "code": "R01",
    "group": "refs",
    "subGroup": "本地参考文献 (AB/A/B 全23篇)",
    "shortTitle": "Y. Wang et al., Learning-Based Adaptive Optimal Control …",
    "title": "Y. Wang et al., Learning-Based Adaptive Optimal Control for Dual-Arm UAM Catching (T-MECH 2026)",
    "authorOrMeta": "Direction AB 参考文献 [01]",
    "pages": 14,
    "sizeMb": 3.76,
    "pdfUrl": "./docs-enc/papers/R01.pdf.enc"
  },
  {
    "id": "R02",
    "code": "R02",
    "group": "refs",
    "subGroup": "本地参考文献 (AB/A/B 全23篇)",
    "shortTitle": "X. Liang et al., Observer-Based Nonlinear Control for Du…",
    "title": "X. Liang et al., Observer-Based Nonlinear Control for Dual-Arm AM Uncertain CoM (T-ASE 2025)",
    "authorOrMeta": "Direction AB 参考文献 [02]",
    "pages": 12,
    "sizeMb": 4.24,
    "pdfUrl": "./docs-enc/papers/R02.pdf.enc"
  },
  {
    "id": "R03",
    "code": "R03",
    "group": "refs",
    "subGroup": "本地参考文献 (AB/A/B 全23篇)",
    "shortTitle": "W. Deng et al., Whole-Body Integrated Motion Planning fo…",
    "title": "W. Deng et al., Whole-Body Integrated Motion Planning for Aerial Manipulators (T-RO 2025)",
    "authorOrMeta": "Direction AB 参考文献 [03]",
    "pages": 19,
    "sizeMb": 6.88,
    "pdfUrl": "./docs-enc/papers/R03.pdf.enc"
  },
  {
    "id": "R04",
    "code": "R04",
    "group": "refs",
    "subGroup": "本地参考文献 (AB/A/B 全23篇)",
    "shortTitle": "G. D'Ago et al., Model-Based Oscillation Suppression for…",
    "title": "G. D'Ago et al., Model-Based Oscillation Suppression for Cable-Suspended Dual-Arm AM (ICUAS 2024)",
    "authorOrMeta": "Direction AB 参考文献 [04]",
    "pages": 8,
    "sizeMb": 4.61,
    "pdfUrl": "./docs-enc/papers/R04.pdf.enc"
  },
  {
    "id": "R05",
    "code": "R05",
    "group": "refs",
    "subGroup": "本地参考文献 (AB/A/B 全23篇)",
    "shortTitle": "D. Liu et al., Contact-Aware Incremental MPC for an Unde…",
    "title": "D. Liu et al., Contact-Aware Incremental MPC for an Underactuated Aerial Manipulator (RA-L 2026)",
    "authorOrMeta": "Direction AB 参考文献 [05]",
    "pages": 8,
    "sizeMb": 6.67,
    "pdfUrl": "./docs-enc/papers/R05.pdf.enc"
  },
  {
    "id": "R06",
    "code": "R06",
    "group": "refs",
    "subGroup": "本地参考文献 (AB/A/B 全23篇)",
    "shortTitle": "I. Mandralis et al., Quadrotor Morpho-Transition Learnin…",
    "title": "I. Mandralis et al., Quadrotor Morpho-Transition Learning vs Model-Based Control (IROS 2025)",
    "authorOrMeta": "Direction AB 参考文献 [06]",
    "pages": 8,
    "sizeMb": 11.18,
    "pdfUrl": "./docs-enc/papers/R06.pdf.enc"
  },
  {
    "id": "R07",
    "code": "R07",
    "group": "refs",
    "subGroup": "本地参考文献 (AB/A/B 全23篇)",
    "shortTitle": "G. Cioffi et al., HDVIO2.0 Wind and Disturbance Estimati…",
    "title": "G. Cioffi et al., HDVIO2.0 Wind and Disturbance Estimation with Hybrid Dynamics VIO (T-RO 2025)",
    "authorOrMeta": "Direction AB 参考文献 [07]",
    "pages": 16,
    "sizeMb": 3.19,
    "pdfUrl": "./docs-enc/papers/R07.pdf.enc"
  },
  {
    "id": "R08",
    "code": "R08",
    "group": "refs",
    "subGroup": "本地参考文献 (AB/A/B 全23篇)",
    "shortTitle": "J. Pan et al., Learning on the Fly Rapid Policy Adaptati…",
    "title": "J. Pan et al., Learning on the Fly Rapid Policy Adaptation via Differentiable Simulation (RA-L 2026)",
    "authorOrMeta": "Direction AB 参考文献 [08]",
    "pages": 8,
    "sizeMb": 1.99,
    "pdfUrl": "./docs-enc/papers/R08.pdf.enc"
  },
  {
    "id": "R09",
    "code": "R09",
    "group": "refs",
    "subGroup": "本地参考文献 (AB/A/B 全23篇)",
    "shortTitle": "L. Pan et al., Online Learning-Enhanced High Order Adapt…",
    "title": "L. Pan et al., Online Learning-Enhanced High Order Adaptive Safety Control (RA-L 2026)",
    "authorOrMeta": "Direction AB 参考文献 [09]",
    "pages": 8,
    "sizeMb": 6.72,
    "pdfUrl": "./docs-enc/papers/R09.pdf.enc"
  },
  {
    "id": "R10",
    "code": "R10",
    "group": "refs",
    "subGroup": "本地参考文献 (AB/A/B 全23篇)",
    "shortTitle": "J. Heeg et al., Learning Quadrotor Control From Visual F…",
    "title": "J. Heeg et al., Learning Quadrotor Control From Visual Features Using DiffSim (ICRA 2025)",
    "authorOrMeta": "Direction AB 参考文献 [10]",
    "pages": 7,
    "sizeMb": 2.62,
    "pdfUrl": "./docs-enc/papers/R10.pdf.enc"
  },
  {
    "id": "R11",
    "code": "R11",
    "group": "refs",
    "subGroup": "本地参考文献 (AB/A/B 全23篇)",
    "shortTitle": "A. Jin et al., Neural Predictor for Flight Control With …",
    "title": "A. Jin et al., Neural Predictor for Flight Control With Payload (RA-L 2025)",
    "authorOrMeta": "Direction AB 参考文献 [11]",
    "pages": 8,
    "sizeMb": 2.66,
    "pdfUrl": "./docs-enc/papers/R11.pdf.enc"
  },
  {
    "id": "R12",
    "code": "R12",
    "group": "refs",
    "subGroup": "本地参考文献 (AB/A/B 全23篇)",
    "shortTitle": "Y. Xu et al., A Real-Sim-Real (RSR) Loop Framework for G…",
    "title": "Y. Xu et al., A Real-Sim-Real (RSR) Loop Framework for Generalizable Robotic Policy Transfer (2025)",
    "authorOrMeta": "Direction AB 参考文献 [12]",
    "pages": 8,
    "sizeMb": 2.12,
    "pdfUrl": "./docs-enc/papers/R12.pdf.enc"
  },
  {
    "id": "R13",
    "code": "R13",
    "group": "refs",
    "subGroup": "本地参考文献 (AB/A/B 全23篇)",
    "shortTitle": "D. Lapandic et al., Meta-Learning Augmented MPC for Dist…",
    "title": "D. Lapandic et al., Meta-Learning Augmented MPC for Disturbance-Aware Quadrotors (L-CSS 2024)",
    "authorOrMeta": "Direction AB 参考文献 [13]",
    "pages": 6,
    "sizeMb": 0.8,
    "pdfUrl": "./docs-enc/papers/R13.pdf.enc"
  },
  {
    "id": "R14",
    "code": "R14",
    "group": "refs",
    "subGroup": "本地参考文献 (AB/A/B 全23篇)",
    "shortTitle": "A. M. Annaswamy et al., Integration of Adaptive Control …",
    "title": "A. M. Annaswamy et al., Integration of Adaptive Control and RL for Real-Time Control (TAC 2023)",
    "authorOrMeta": "Direction AB 参考文献 [14]",
    "pages": 16,
    "sizeMb": 0.68,
    "pdfUrl": "./docs-enc/papers/R14.pdf.enc"
  },
  {
    "id": "R15",
    "code": "R15",
    "group": "refs",
    "subGroup": "本地参考文献 (AB/A/B 全23篇)",
    "shortTitle": "N. Wiedemann et al., Training Efficient Controllers via …",
    "title": "N. Wiedemann et al., Training Efficient Controllers via Analytic Policy Gradient (ICRA 2023)",
    "authorOrMeta": "Direction AB 参考文献 [15]",
    "pages": 9,
    "sizeMb": 0.49,
    "pdfUrl": "./docs-enc/papers/R15.pdf.enc"
  },
  {
    "id": "R16",
    "code": "R16",
    "group": "refs",
    "subGroup": "本地参考文献 (AB/A/B 全23篇)",
    "shortTitle": "L. Metz et al., Gradients are Not All You Need (arXiv 20…",
    "title": "L. Metz et al., Gradients are Not All You Need (arXiv 2021)",
    "authorOrMeta": "Direction AB 参考文献 [16]",
    "pages": 22,
    "sizeMb": 0.72,
    "pdfUrl": "./docs-enc/papers/R16.pdf.enc"
  },
  {
    "id": "R17",
    "code": "R17",
    "group": "refs",
    "subGroup": "本地参考文献 (AB/A/B 全23篇)",
    "shortTitle": "S. Ujjawal et al., Learn Structure, Adapt on the Fly Mul…",
    "title": "S. Ujjawal et al., Learn Structure, Adapt on the Fly Multi-Scale Residual Learning (IROS 2026)",
    "authorOrMeta": "Direction AB 参考文献 [17]",
    "pages": 8,
    "sizeMb": 3.26,
    "pdfUrl": "./docs-enc/papers/R17.pdf.enc"
  },
  {
    "id": "R18",
    "code": "R18",
    "group": "refs",
    "subGroup": "本地参考文献 (AB/A/B 全23篇)",
    "shortTitle": "J. Kubel et al., Energy-Based Regularization for Residua…",
    "title": "J. Kubel et al., Energy-Based Regularization for Residual Dynamics in Neural MPC (arXiv 2026)",
    "authorOrMeta": "Direction AB 参考文献 [18]",
    "pages": 7,
    "sizeMb": 4.99,
    "pdfUrl": "./docs-enc/papers/R18.pdf.enc"
  },
  {
    "id": "R19",
    "code": "R19",
    "group": "refs",
    "subGroup": "本地参考文献 (AB/A/B 全23篇)",
    "shortTitle": "H. Liu et al., Quadrotor Aggressive Control Angular Acce…",
    "title": "H. Liu et al., Quadrotor Aggressive Control Angular Acceleration Feedback INDI (T-IE 2025)",
    "authorOrMeta": "Direction AB 参考文献 [19]",
    "pages": 11,
    "sizeMb": 2.05,
    "pdfUrl": "./docs-enc/papers/R19.pdf.enc"
  },
  {
    "id": "R20",
    "code": "R20",
    "group": "refs",
    "subGroup": "本地参考文献 (AB/A/B 全23篇)",
    "shortTitle": "E. Tal and S. Karaman, Accurate Tracking of Aggressive Q…",
    "title": "E. Tal and S. Karaman, Accurate Tracking of Aggressive Quadrotor Trajectories INDI (T-CST 2021)",
    "authorOrMeta": "Direction AB 参考文献 [20]",
    "pages": 16,
    "sizeMb": 4.49,
    "pdfUrl": "./docs-enc/papers/R20.pdf.enc"
  },
  {
    "id": "R21",
    "code": "R21",
    "group": "refs",
    "subGroup": "本地参考文献 (AB/A/B 全23篇)",
    "shortTitle": "S. Sun et al., Incremental Nonlinear Fault-Tolerant Cont…",
    "title": "S. Sun et al., Incremental Nonlinear Fault-Tolerant Control of a Quadrotor (T-RO 2021)",
    "authorOrMeta": "Direction AB 参考文献 [21]",
    "pages": 15,
    "sizeMb": 5.25,
    "pdfUrl": "./docs-enc/papers/R21.pdf.enc"
  },
  {
    "id": "R22",
    "code": "R22",
    "group": "refs",
    "subGroup": "本地参考文献 (AB/A/B 全23篇)",
    "shortTitle": "G. Torrente et al., Data-Driven MPC for Quadrotors (RA-L…",
    "title": "G. Torrente et al., Data-Driven MPC for Quadrotors (RA-L 2021)",
    "authorOrMeta": "Direction AB 参考文献 [22]",
    "pages": 8,
    "sizeMb": 3.2,
    "pdfUrl": "./docs-enc/papers/R22.pdf.enc"
  },
  {
    "id": "R23",
    "code": "R23",
    "group": "refs",
    "subGroup": "本地参考文献 (AB/A/B 全23篇)",
    "shortTitle": "L. Bauersfeld et al., NeuroBEM Hybrid Aerodynamic Quadro…",
    "title": "L. Bauersfeld et al., NeuroBEM Hybrid Aerodynamic Quadrotor Model (RSS 2021)",
    "authorOrMeta": "Direction AB 参考文献 [23]",
    "pages": 11,
    "sizeMb": 7.57,
    "pdfUrl": "./docs-enc/papers/R23.pdf.enc"
  },
  {
    "id": "R24",
    "code": "R24",
    "group": "refs",
    "subGroup": "本地参考文献 (灰箱辨识 4篇)",
    "shortTitle": "Data-Driven System Identification of Quadrotors Subject …",
    "title": "Data-Driven System Identification of Quadrotors Subject to Motor Delays",
    "authorOrMeta": "Grey-Box SysID 本地参考文献 (R24)",
    "pages": 8,
    "sizeMb": 3.07,
    "pdfUrl": "./docs-enc/papers/R24.pdf.enc"
  },
  {
    "id": "R25",
    "code": "R25",
    "group": "refs",
    "subGroup": "本地参考文献 (灰箱辨识 4篇)",
    "shortTitle": "Data-driven dynamics modeling of miniature robotic blimp…",
    "title": "Data-driven dynamics modeling of miniature robotic blimps using neural ODEs",
    "authorOrMeta": "Grey-Box SysID 本地参考文献 (R25)",
    "pages": 8,
    "sizeMb": 4.24,
    "pdfUrl": "./docs-enc/papers/R25.pdf.enc"
  },
  {
    "id": "R26",
    "code": "R26",
    "group": "refs",
    "subGroup": "本地参考文献 (灰箱辨识 4篇)",
    "shortTitle": "Modeling and control of a quadrotor UAV with tilting pro…",
    "title": "Modeling and control of a quadrotor UAV with tilting propellers",
    "authorOrMeta": "Grey-Box SysID 本地参考文献 (R26)",
    "pages": 8,
    "sizeMb": 2.06,
    "pdfUrl": "./docs-enc/papers/R26.pdf.enc"
  },
  {
    "id": "R27",
    "code": "R27",
    "group": "refs",
    "subGroup": "本地参考文献 (灰箱辨识 4篇)",
    "shortTitle": "Non-asymptotic Closed-Loop System Identification",
    "title": "Non-asymptotic Closed-Loop System Identification",
    "authorOrMeta": "Grey-Box SysID 本地参考文献 (R27)",
    "pages": 10,
    "sizeMb": 0.71,
    "pdfUrl": "./docs-enc/papers/R27.pdf.enc"
  }
];

export const PDF_CATALOG_BY_ID: Record<string, PdfCatalogDoc> = Object.fromEntries(
  PDF_CATALOG.map((d) => [d.id, d]),
);
