import { ModuleId } from '../storage/localStore';

export interface GlossaryEntry {
  id: string;
  title: string;
  english: string;
  definition: string;
  rules: string[];
  example: string;
  pitfalls: string[];
  relatedModule: ModuleId;
  relatedModuleLabel: string;
}

export const GLOSSARY_ENTRIES: GlossaryEntry[] = [
  {
    id: 'bases-weights',
    title: '1. 进制与位权',
    english: 'Radix & Positional Weight',
    definition: '进位计数制用基数 R 和各个数位上的权值 R^k 唯一表示一个非负数学整数，不同进制只是同一数值的不同书写形式。',
    rules: [
      '展开公式：Value = Σ d_k × R^k。',
      '十进制转二进制：整数部分“除 2 取余、逆序排列”；小数部分“乘 2 取整、顺序排列”。',
      '二进制与八进制按 3 位一组映射，与十六进制按 4 位一组映射。',
    ],
    example: '(2A)₁₆ = 2×16 + 10×1 = (42)₁₀ = (101010)₂ = (52)₈。',
    pitfalls: [
      '混淆“转换过程”与“机器编码”：十进制 -5 的数学二进制是 -101₂，不等同于 8 位补码 11111011。',
      '误以为所有有限十进制小数都能在二进制中有限表示（例如 0.1 是无限循环二进制小数）。',
    ],
    relatedModule: 'base-converter',
    relatedModuleLabel: '前往进制转换器',
  },
  {
    id: 'unsigned-integers',
    title: '2. 无符号整数',
    english: 'Unsigned Integers',
    definition: '在固定位宽 n 位下，将所有 n 位全部作为数值位解释，用于表示非负整数。',
    rules: [
      '可表示范围：[0, 2^n - 1]。',
      '8 位：0 ~ 255；16 位：0 ~ 65,535；32 位：0 ~ 4,294,967,295；64 位：0 ~ 18,446,744,073,709,551,615。',
    ],
    example: '8 位位串 11111111 作为无符号数解释为 255（0xFF）。',
    pitfalls: [
      '在 JavaScript 中直接用 Number 表示 64 位无符号整数会在超过 2^53 - 1 时丢失精度，必须使用 BigInt。',
    ],
    relatedModule: 'integer-lab',
    relatedModuleLabel: '前往整数编码实验室',
  },
  {
    id: 'signed-encodings',
    title: '3. 原码、反码、补码',
    english: "Sign-Magnitude, One's & Two's Complement",
    definition: '三种在固定位宽二进制中表示有符号整数的编码方案；现代计算机几乎统一采用补码。',
    rules: [
      '原码：最高位为符号位（0正1负），其余 n-1 位为绝对值；存在 +0 (000...0) 和 -0 (100...0)。',
      '反码：正数同原码；负数由对应正数按位取反得到；存在 +0 (000...0) 和 -0 (111...1)。',
      '补码：最高位权值为 -2^(n-1)，其余位权值为正；负数等于对应正数按位取反再加 1，零唯一，范围为 [-2^(n-1), 2^(n-1) - 1]。',
    ],
    example: '8 位 -5：原码 10000101，反码 11111010，补码 11111011。',
    pitfalls: [
      '最小负数（如 8 位 -128 = 10000000）没有同位宽的正相反数 +128。',
      '补码中只有一种零（全 0），原码和反码均有正负两个零。',
    ],
    relatedModule: 'integer-lab',
    relatedModuleLabel: '前往整数编码实验室',
  },
  {
    id: 'fixed-width-modulo',
    title: '4. 定长整数与模运算',
    english: 'Fixed-Width Integers & Modular Arithmetic',
    definition: '计算机寄存器位宽固定为 n 位，任何超出 n 位的结果都会天然丢弃高位，形成模 2^n 的同余环。',
    rules: [
      'n 位补码中，-x 与 (2^n - x) 在模 2^n 下同余，因此减法 A - B 可直接用加法器计算 A + (~B) + 1。',
      '截断（wrap-around）后得到的位串值不再等于原数学整数。',
    ],
    example: '8 位下 255 + 1 ≡ 0 (mod 256)，127 + 1 在补码环上绕回为 -128。',
    pitfalls: [
      '将固定宽度截断结果误认为数学精确结果。',
    ],
    relatedModule: 'overflow-lab',
    relatedModuleLabel: '前往溢出实验室',
  },
  {
    id: 'bitwise-operations',
    title: '5. 位运算',
    english: 'Bitwise Operations & Shifts',
    definition: '直接对二进制位串逐位执行布尔逻辑（AND/OR/XOR/NOT）或整体移位（左移、逻辑右移、算术右移）。',
    rules: [
      'AND (&) 常用于掩码提取；OR (|) 常用于置 1；XOR (^) 常用于翻转位；NOT (~) 在固定位宽内逐位取反。',
      '逻辑右移（LSR, >>>）左侧一律补 0；算术右移（ASR, >>）左侧复制符号位以保持有符号数符号。',
    ],
    example: '8 位 11110000 (-16) 右移 2 位：逻辑右移得 00111100 (+60)，算术右移得 11111100 (-4)。',
    pitfalls: [
      'JavaScript 普通按位运算符会把操作数强制转为 32 位有符号整数，64 位运算必须使用 BigInt 与掩码。',
      '不同编程语言对负数右移和移位位数 >= 位宽的行为规定不同。',
    ],
    relatedModule: 'bitwise-lab',
    relatedModuleLabel: '前往位运算实验室',
  },
  {
    id: 'overflow',
    title: '6. 溢出',
    english: 'Arithmetic Overflow vs Carry',
    definition: '当运算的精确数学结果超出当前位宽与编码类型所能表示的范围时，即发生溢出。',
    rules: [
      '无符号加法溢出：最高位向外产生进位 C_n = 1；无符号减法溢出：产生借位（A < B）。',
      '有符号补码溢出：OF = C_{n-1} ⊕ C_n（等价于：同号相加结果变号，或异号相减结果与被减数异号）。',
    ],
    example: '8 位补码 10 + (-3) = 7 时，C_7=1 且 C_8=1，虽有最高位进位但 OF = 1⊕1 = 0，没有溢出！',
    pitfalls: [
      '最常见误区：把“最高位产生进位 C_n = 1”直接等同于“有符号补码溢出”。',
    ],
    relatedModule: 'overflow-lab',
    relatedModuleLabel: '前往溢出实验室',
  },
  {
    id: 'ieee754-basics',
    title: '7. IEEE 754 浮点数',
    english: 'IEEE 754 Floating-Point Format',
    definition: '现代计算机表示实数近似值的国际标准，将位串划分为符号位 Sign、阶码 Exponent 与尾数字段 Fraction。',
    rules: [
      'binary32（单精度）：1 位 Sign + 8 位 Exponent (Bias=127) + 23 位 Fraction。',
      'binary64（双精度）：1 位 Sign + 11 位 Exponent (Bias=1023) + 52 位 Fraction。',
      '正规数数值公式：(-1)^S × (1 + Fraction / 2^p) × 2^(E - Bias)。',
    ],
    example: 'binary32 的 0.5：S=0，E=126 (e=-1)，Fraction=0，十六进制为 0x3F000000。',
    pitfalls: [
      '把阶码字段无符号值 E 直接当成实际指数 e，忘记减去偏置值 Bias。',
      '忽略正零 (+0) 与负零 (-0) 的符号位差异。',
    ],
    relatedModule: 'ieee754-lab',
    relatedModuleLabel: '前往 IEEE 754 实验室',
  },
  {
    id: 'normal-subnormal',
    title: '8. 正规数与非正规数',
    english: 'Normal, Subnormal & Special Values',
    definition: 'IEEE 754 根据阶码字段是否为全 0 或全 1，将浮点数分为正规数、非正规数、零、无穷大与 NaN 五大类。',
    rules: [
      '0 < E < MaxE：正规数（Normal），有效数有隐含前导 1，实际指数 e = E - Bias。',
      'E = 0, Fraction ≠ 0：非正规数（Subnormal），无隐含 1（前导 0），实际指数固定为 1 - Bias，实现渐进下溢。',
      'E = 0, Fraction = 0：±0；E = MaxE, Fraction = 0：±Infinity；E = MaxE, Fraction ≠ 0：NaN。',
    ],
    example: 'binary32 最小正非正规数为 0x00000001 = 2^(-149)；最小正正规数为 0x00800000 = 2^(-126)。',
    pitfalls: [
      '误以为非正规数的有效指数是 -Bias（实际上是 1 - Bias，以与最小正规数平滑衔接）。',
      '误以为 NaN 只有唯一一种位模式（任何阶码全 1 且尾数非 0 的位模式都是 NaN）。',
    ],
    relatedModule: 'ieee754-lab',
    relatedModuleLabel: '前往 IEEE 754 实验室',
  },
  {
    id: 'float-rounding',
    title: '9. 浮点数精度与舍入',
    english: 'Precision & roundTiesToEven',
    definition: '由于尾数字段位数有限，无法有限表示的实数必须按舍入规则近似为最接近的可表示二进制浮点数。',
    rules: [
      'IEEE 754 默认采用 roundTiesToEven（向最接近值舍入，恰好居中时向最低位为偶数的方向舍入）。',
      'binary32 不能通过简单截断尾数得到，必须正确舍入。',
    ],
    example: '0.1 在 binary32 中舍入为 0x3DCCCCCD，精确值为 0.100000001490116119384765625（而非简单截断的 0x3DCCCCCC）。',
    pitfalls: [
      '把编程语言打印出的简短十进制文本（如 "0.1"）误当成内存中存储的精确值。',
    ],
    relatedModule: 'ieee754-lab',
    relatedModuleLabel: '前往 IEEE 754 实验室',
  },
];
