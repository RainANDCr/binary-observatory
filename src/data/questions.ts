import { convertBase } from '../core/bases/convertBase';
import { encodeSignedFromDecimal } from '../core/integers/encodeSigned';
import { getTwosComplementRange } from '../core/integers/ranges';
import { computeBitwiseBinary } from '../core/bitwise/operations';
import { computeShift } from '../core/bitwise/shifts';
import { computeFixedArithmetic } from '../core/overflow/detectOverflow';
import { encodeFloatFromDecimalInput, encodeFloatFromHexInput } from '../core/ieee754/encodeFloat';
import { ModuleId } from '../storage/localStore';

export type QuestionTopic =
  | 'bases'
  | 'integers'
  | 'bitwise'
  | 'overflow'
  | 'ieee754';

export type Difficulty = 'beginner' | 'intermediate' | 'challenge';

export interface PracticeQuestion {
  id: string;
  topic: QuestionTopic;
  topicLabel: string;
  difficulty: Difficulty;
  difficultyLabel: string;
  prompt: string;
  inputHint: string;
  relatedModule: ModuleId;
  computeAnswer: () => string;
  normalizeInput?: (s: string) => string;
  steps: string[];
  wrongHint: string;
}

function normDefault(s: string): string {
  return s.trim().replace(/\s+/g, '').toUpperCase();
}

export const PRACTICE_QUESTIONS: PracticeQuestion[] = [
  {
    id: 'q-base-1',
    topic: 'bases',
    topicLabel: '进制转换',
    difficulty: 'beginner',
    difficultyLabel: '入门',
    prompt: '将十进制整数 42 转换为二进制（无需前导 0）。',
    inputHint: '例如：101010',
    relatedModule: 'base-converter',
    computeAnswer: () => {
      const r = convertBase('42', 10);
      return r.ok ? r.data.binary : '';
    },
    steps: [
      '42 ÷ 2 = 21 余 0',
      '21 ÷ 2 = 10 余 1',
      '10 ÷ 2 = 5 余 0，5 ÷ 2 = 2 余 1，2 ÷ 2 = 1 余 0，1 ÷ 2 = 0 余 1',
      '余数逆序排列得到 101010（32 + 8 + 2 = 42）。',
    ],
    wrongHint: '检查是否把除 2 取余的顺序写反了（最先得到的余数是最低位）。',
  },
  {
    id: 'q-base-2',
    topic: 'bases',
    topicLabel: '进制转换',
    difficulty: 'beginner',
    difficultyLabel: '入门',
    prompt: '将十六进制 2A 转换为十进制整数。',
    inputHint: '输入十进制数字',
    relatedModule: 'base-converter',
    computeAnswer: () => {
      const r = convertBase('2A', 16);
      return r.ok ? r.data.decimal : '';
    },
    steps: [
      '十六进制字母 A 对应十进制 10。',
      '按位权展开：2 × 16¹ + 10 × 16⁰ = 32 + 10 = 42。',
    ],
    wrongHint: '注意十六进制中 A=10、B=11、…、F=15，且高位权值是 16 的幂而非 10 的幂。',
  },
  {
    id: 'q-int-1',
    topic: 'integers',
    topicLabel: '整数编码',
    difficulty: 'beginner',
    difficultyLabel: '入门',
    prompt: '写出十进制 -5 的 8 位补码（Two\'s Complement）二进制位串。',
    inputHint: '输入 8 位 0/1',
    relatedModule: 'integer-lab',
    computeAnswer: () => {
      const r = encodeSignedFromDecimal('-5', 8);
      return r.ok ? r.data.twosComplement.bits : '';
    },
    steps: [
      '+5 的 8 位二进制为 00000101。',
      '按位取反（得到反码）：11111010。',
      '最低位加 1（得到补码）：11111011（验证：-128 + 123 = -5）。',
    ],
    wrongHint: '检查是否漏掉了“取反后加 1”（11111010 是反码，10000101 是原码）。',
  },
  {
    id: 'q-int-2',
    topic: 'integers',
    topicLabel: '整数编码',
    difficulty: 'intermediate',
    difficultyLabel: '进阶',
    prompt: '16 位有符号补码能表示的最小十进制整数是多少？',
    inputHint: '例如：-32768',
    relatedModule: 'integer-lab',
    computeAnswer: () => getTwosComplementRange(16).min.toString(10),
    steps: [
      'n 位补码的范围是 [-2^(n-1), 2^(n-1) - 1]。',
      '当 n = 16 时，最小值为 -2^15 = -32768，位模式为 1000 0000 0000 0000。',
    ],
    wrongHint: '补码最小负数是 -2^(n-1)，比正数最大值的绝对值多 1（不是 -32767）。',
  },
  {
    id: 'q-int-3',
    topic: 'integers',
    topicLabel: '整数编码',
    difficulty: 'challenge',
    difficultyLabel: '挑战',
    prompt: '8 位反码（One\'s Complement）中，负零（-0）的 8 位二进制位串是什么？',
    inputHint: '输入 8 位 0/1',
    relatedModule: 'integer-lab',
    computeAnswer: () => {
      const r = encodeSignedFromDecimal('-0', 8);
      return r.ok ? r.data.onesComplement.bits : '';
    },
    steps: [
      '+0 的 8 位二进制为 00000000。',
      '反码将对应正数按位取反，因此 -0 的反码为 11111111。',
      '（对比：原码的 -0 是 10000000；补码不存在 -0，只有 00000000。）',
    ],
    wrongHint: '不要混淆原码的 -0 (10000000) 与反码的 -0 (11111111)。',
  },
  {
    id: 'q-bw-1',
    topic: 'bitwise',
    topicLabel: '位运算',
    difficulty: 'beginner',
    difficultyLabel: '入门',
    prompt: '计算 8 位按位异或：10101010 XOR 11001100（写出 8 位二进制结果）。',
    inputHint: '输入 8 位 0/1',
    relatedModule: 'bitwise-lab',
    computeAnswer: () => {
      const r = computeBitwiseBinary('XOR', '10101010', '11001100', 8);
      return r.ok ? r.data.resultBits : '';
    },
    steps: [
      'XOR 规则：两位不同为 1，相同为 0。',
      '高 4 位：1010 XOR 1100 = 0110；低 4 位：1010 XOR 1100 = 0110。',
      '合并结果为 01100110。',
    ],
    wrongHint: '逐位核对：1^1=0、0^0=0、1^0=1、0^1=1。',
  },
  {
    id: 'q-bw-2',
    topic: 'bitwise',
    topicLabel: '位运算',
    difficulty: 'intermediate',
    difficultyLabel: '进阶',
    prompt: '对 8 位位串 11110000（补码 -16）执行算术右移 2 位（ASR），结果的 8 位二进制是什么？',
    inputHint: '输入 8 位 0/1',
    relatedModule: 'bitwise-lab',
    computeAnswer: () => {
      const r = computeShift('ASR', '11110000', 2, 8);
      return r.ok ? r.data.resultBits : '';
    },
    steps: [
      '原符号位为 1。',
      '算术右移 2 位：右侧移出 00，左侧复制符号位补入 2 个 1。',
      '得到 11111100（补码解释为 -4，即 -16 ÷ 4）。',
    ],
    wrongHint: '如果答了 00111100，那是逻辑右移（LSR）的结果；算术右移需在左侧复制符号位 1。',
  },
  {
    id: 'q-ov-1',
    topic: 'overflow',
    topicLabel: '溢出判断',
    difficulty: 'intermediate',
    difficultyLabel: '进阶',
    prompt: '8 位有符号补码计算 127 + 1，固定 8 位结果按补码解释的十进制值是多少？',
    inputHint: '输入十进制整数（含正负号）',
    relatedModule: 'overflow-lab',
    computeAnswer: () => {
      const r = computeFixedArithmetic(127n, 1n, 'ADD', 'signed', 8);
      return r.ok ? r.data.interpretedResult.toString(10) : '';
    },
    steps: [
      '127 的 8 位补码为 01111111，加 1 得 10000000。',
      '两个正数相加结果符号位变为 1（C_7=1, C_8=0），发生有符号溢出。',
      '10000000 按 8 位补码解释为 -128。',
    ],
    wrongHint: '128 超出了 8 位补码上限 127，会绕回至最小负数 -128。',
  },
  {
    id: 'q-ov-2',
    topic: 'overflow',
    topicLabel: '溢出判断',
    difficulty: 'challenge',
    difficultyLabel: '挑战',
    prompt: '8 位有符号补码计算 10 + (-3)，最高位进位 C_8 = 1。请问该运算是否发生有符号溢出？（回答 YES 或 NO）',
    inputHint: '输入 YES 或 NO',
    relatedModule: 'overflow-lab',
    computeAnswer: () => {
      const r = computeFixedArithmetic(10n, -3n, 'ADD', 'signed', 8);
      return r.ok ? (r.data.signedOverflow ? 'YES' : 'NO') : '';
    },
    steps: [
      '10 + (-3) = 7，完全落在 [-128, 127] 内。',
      '进入符号位的进位 C_7 = 1，最高位向外进位 C_8 = 1。',
      '有符号溢出标志 OF = C_7 ⊕ C_8 = 1 ⊕ 1 = 0（未溢出）。最高位产生进位不等于有符号溢出！',
    ],
    wrongHint: '不要把最高位进位 C_n = 1 直接当成有符号溢出；正数加负数永远不会发生有符号溢出。',
  },
  {
    id: 'q-f-1',
    topic: 'ieee754',
    topicLabel: 'IEEE 754',
    difficulty: 'intermediate',
    difficultyLabel: '进阶',
    prompt: '在 IEEE 754 binary32（单精度，Bias=127）中，浮点数 0.5 的 8 位阶码字段无符号整数值 E 是多少？',
    inputHint: '输入十进制整数（例如 126）',
    relatedModule: 'ieee754-lab',
    computeAnswer: () => {
      const r = encodeFloatFromDecimalInput('0.5', 'binary32');
      return r.ok ? String(r.data.rawExponent) : '';
    },
    steps: [
      '0.5 = 1.0 × 2^(-1)，所以实际有效指数 e = -1。',
      'binary32 偏置值 Bias = 127，因此存储的阶码字段 E = e + Bias = -1 + 127 = 126（01111110₂）。',
    ],
    wrongHint: '不要把实际指数 -1 直接当成阶码字段，需要加上偏置值 Bias = 127。',
  },
  {
    id: 'q-f-2',
    topic: 'ieee754',
    topicLabel: 'IEEE 754',
    difficulty: 'challenge',
    difficultyLabel: '挑战',
    prompt: 'IEEE 754 binary32 十六进制位模式 0x00000001 属于哪一类数值？（回答 normal / subnormal / zero / infinity / nan）',
    inputHint: '输入英文类别名',
    relatedModule: 'ieee754-lab',
    computeAnswer: () => {
      const r = encodeFloatFromHexInput('00000001', 'binary32');
      return r.ok ? r.data.category : '';
    },
    normalizeInput: (s) => s.trim().toLowerCase(),
    steps: [
      '0x00000001 的符号位为 0，8 位阶码全为 0，23 位尾数最低位为 1（非零）。',
      '阶码全 0 且尾数非 0 定义为非正规数（subnormal），表示最小的正非零单精度浮点数 2^(-149)。',
    ],
    wrongHint: '阶码全 0 且尾数全 0 才是 zero；阶码全 0 且尾数非 0 是 subnormal（非正规数）。',
  },
  {
    id: 'q-f-3',
    topic: 'ieee754',
    topicLabel: 'IEEE 754',
    difficulty: 'intermediate',
    difficultyLabel: '进阶',
    prompt:
      '已知 IEEE 754 binary32 的字段为：Sign = 0，Exponent = 10000000 (128)，Fraction = 10000000000000000000000。它解码后的十进制数值是多少？',
    inputHint: '输入十进制小数或整数（例如 3）',
    relatedModule: 'ieee754-lab',
    computeAnswer: () => {
      const r = encodeFloatFromHexInput('40400000', 'binary32');
      return r.ok ? r.data.exactDecimal : '';
    },
    steps: [
      'Sign = 0 表示正数。',
      'Exponent = 128，实际指数 e = 128 - 127 = 1。',
      '正规数隐含前导 1，有效数 Significand = 1.1₂ = 1 + 0.5 = 1.5。',
      '最终数值 = +1.5 × 2^1 = 3。',
    ],
    wrongHint: '记得正规数有隐含前导 1（1 + 0.5 = 1.5），且实际指数 e = E - 127 = 1。',
  },
  {
    id: 'q-f-4',
    topic: 'ieee754',
    topicLabel: 'IEEE 754',
    difficulty: 'challenge',
    difficultyLabel: '挑战',
    prompt:
      '将 IEEE 754 binary32 十六进制位模式 0xC1540000 解码为精确十进制浮点数。',
    inputHint: '例如：-13.25',
    relatedModule: 'ieee754-lab',
    computeAnswer: () => {
      const r = encodeFloatFromHexInput('C1540000', 'binary32');
      return r.ok ? r.data.exactDecimal : '';
    },
    steps: [
      '0xC1540000 展开为二进制：1 | 10000010 | 10101000000000000000000。',
      'Sign = 1（负号）；Exponent = 130 ⇒ 实际指数 e = 130 - 127 = 3。',
      'Fraction = 10101₂ × 2^(-5) ⇒ 有效数 = 1.10101₂ = 1 + 0.5 + 0.125 + 0.03125 = 1.65625。',
      '最终数值 = -1.65625 × 2^3 = -13.25。',
    ],
    wrongHint: '先展开成 32 位二进制再按 1+8+23 拆分：Sign=1，E=130(e=3)，1.10101₂ × 8 = 1101.01₂ = 13.25。',
  },
];

function pickRandom<T>(arr: readonly T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

export function generateDynamicQuestion(
  topic: QuestionTopic | 'all' = 'all',
  difficulty: Difficulty | 'all' = 'all'
): PracticeQuestion {
  const topics: QuestionTopic[] =
    topic === 'all' ? ['bases', 'integers', 'bitwise', 'overflow', 'ieee754'] : [topic];
  const chosenTopic = pickRandom(topics);
  const chosenDiff: Difficulty =
    difficulty === 'all' ? pickRandom(['beginner', 'intermediate', 'challenge']) : difficulty;
  const diffLabel =
    chosenDiff === 'beginner' ? '入门' : chosenDiff === 'intermediate' ? '进阶' : '挑战';
  const uid = `dyn-${Date.now()}-${Math.floor(Math.random() * 10000)}`;

  if (chosenTopic === 'bases') {
    const num =
      chosenDiff === 'beginner'
        ? 10 + Math.floor(Math.random() * 54)
        : chosenDiff === 'intermediate'
        ? 64 + Math.floor(Math.random() * 448)
        : 512 + Math.floor(Math.random() * 3584);
    const toHex = Math.random() < 0.5;
    if (toHex) {
      return {
        id: uid,
        topic: 'bases',
        topicLabel: '进制转换（随机生成）',
        difficulty: chosenDiff,
        difficultyLabel: diffLabel,
        prompt: `将十进制整数 ${num} 转换为十六进制（无需 0x 前缀）。`,
        inputHint: '例如：FF',
        relatedModule: 'base-converter',
        computeAnswer: () => {
          const r = convertBase(String(num), 10);
          return r.ok ? r.data.hex : '';
        },
        steps: [
          `将 ${num} 不断除以 16（或先转二进制再每 4 位分组）。`,
          `算法核验结果：0x${num.toString(16).toUpperCase()}。`,
        ],
        wrongHint: '检查 10–15 是否正确映射为 A–F，以及余数是否逆序排列。',
      };
    }
    return {
      id: uid,
      topic: 'bases',
      topicLabel: '进制转换（随机生成）',
      difficulty: chosenDiff,
      difficultyLabel: diffLabel,
      prompt: `将十进制整数 ${num} 转换为二进制（无需前导 0）。`,
      inputHint: '输入 0/1 位串',
      relatedModule: 'base-converter',
      computeAnswer: () => {
        const r = convertBase(String(num), 10);
        return r.ok ? r.data.binary : '';
      },
      steps: [
        `对 ${num} 反复执行除 2 取余，余数自底向上逆序排列。`,
        `算法核验结果：${num.toString(2)}。`,
      ],
      wrongHint: '注意除 2 取余的最先余数是最低位（最右侧）。',
    };
  }

  if (chosenTopic === 'integers') {
    const width = chosenDiff === 'beginner' ? 8 : 8;
    const negVal = -(1 + Math.floor(Math.random() * 126));
    return {
      id: uid,
      topic: 'integers',
      topicLabel: '整数编码（随机生成）',
      difficulty: chosenDiff,
      difficultyLabel: diffLabel,
      prompt: `写出十进制 ${negVal} 的 ${width} 位补码（Two's Complement）二进制位串。`,
      inputHint: `输入 ${width} 位 0/1`,
      relatedModule: 'integer-lab',
      computeAnswer: () => {
        const r = encodeSignedFromDecimal(String(negVal), width);
        return r.ok ? r.data.twosComplement.bits : '';
      },
      steps: [
        `先写出 +${-negVal} 的 8 位二进制：${(-negVal).toString(2).padStart(8, '0')}。`,
        '按位取反得到反码，再最低位加 1 得到补码。',
      ],
      wrongHint: '确认已在正数位串按位取反后“再加 1”，且总长度为 8 位。',
    };
  }

  if (chosenTopic === 'bitwise') {
    const a = 128 + Math.floor(Math.random() * 120);
    const b = 16 + Math.floor(Math.random() * 220);
    const bitsA = a.toString(2).padStart(8, '0');
    const bitsB = b.toString(2).padStart(8, '0');
    const op = pickRandom(['AND', 'OR', 'XOR'] as const);
    return {
      id: uid,
      topic: 'bitwise',
      topicLabel: '位运算（随机生成）',
      difficulty: chosenDiff,
      difficultyLabel: diffLabel,
      prompt: `计算 8 位按位运算：${bitsA} ${op} ${bitsB}（写出 8 位二进制结果）。`,
      inputHint: '输入 8 位 0/1',
      relatedModule: 'bitwise-lab',
      computeAnswer: () => {
        const r = computeBitwiseBinary(op, bitsA, bitsB, 8);
        return r.ok ? r.data.resultBits : '';
      },
      steps: [
        `将 ${bitsA} 与 ${bitsB} 逐位对齐。`,
        `按 ${op} 规则逐位计算即可得到 8 位结果。`,
      ],
      wrongHint: `核对 ${op} 真值表并确保结果保持 8 位长度。`,
    };
  }

  if (chosenTopic === 'overflow') {
    const a = 70 + Math.floor(Math.random() * 57); // 70..126
    const b = 20 + Math.floor(Math.random() * 80); // 20..99
    return {
      id: uid,
      topic: 'overflow',
      topicLabel: '溢出判断（随机生成）',
      difficulty: chosenDiff,
      difficultyLabel: diffLabel,
      prompt: `8 位有符号补码计算 ${a} + ${b}，固定 8 位结果按补码解释的十进制值是多少？`,
      inputHint: '输入十进制整数（含负号）',
      relatedModule: 'overflow-lab',
      computeAnswer: () => {
        const r = computeFixedArithmetic(BigInt(a), BigInt(b), 'ADD', 'signed', 8);
        return r.ok ? r.data.interpretedResult.toString(10) : '';
      },
      steps: [
        `精确数学和为 ${a + b}。`,
        a + b > 127
          ? `超出 8 位补码上限 127，按模 256 绕回为 ${a + b - 256}。`
          : `未超过 127，不发生溢出，结果仍为 ${a + b}。`,
      ],
      wrongHint: '当两个正数在 8 位补码下相加超过 127 时，结果会减去 256 绕回为负数。',
    };
  }

  // ieee754: exact dyadic float decode challenge
  const sign = Math.random() < 0.5 ? 0 : 1;
  const expBias = 127 + pickRandom([-2, -1, 0, 1, 2, 3]);
  const fracChoices = [
    { bits: '00000000000000000000000', desc: '0' },
    { bits: '10000000000000000000000', desc: '0.5' },
    { bits: '01000000000000000000000', desc: '0.25' },
    { bits: '11000000000000000000000', desc: '0.75' },
  ];
  const frac = pickRandom(fracChoices);
  const fullBits = `${sign}${expBias.toString(2).padStart(8, '0')}${frac.bits}`;
  const hex = BigInt(`0b${fullBits}`).toString(16).toUpperCase().padStart(8, '0');
  return {
    id: uid,
    topic: 'ieee754',
    topicLabel: 'IEEE 754（随机生成）',
    difficulty: chosenDiff,
    difficultyLabel: diffLabel,
    prompt: `已知 IEEE 754 binary32 编码：Sign = ${sign}，Exponent = ${expBias.toString(2).padStart(8, '0')} (${expBias})，Fraction 前 4 位为 ${frac.bits.slice(0, 4)}（其余全 0，HEX: 0x${hex}）。它解码后的精确十进制数是多少？`,
    inputHint: '输入精确十进制数（如 -1.5、0.375）',
    relatedModule: 'ieee754-lab',
    computeAnswer: () => {
      const r = encodeFloatFromHexInput(hex, 'binary32');
      return r.ok ? r.data.exactDecimal : '';
    },
    steps: [
      `符号位 S = ${sign}（${sign === 1 ? '负号' : '正号'}）。`,
      `实际指数 e = E - 127 = ${expBias} - 127 = ${expBias - 127}。`,
      `正规数有效数 = 1 + ${frac.desc} = ${1 + Number(frac.desc)}，乘以 2^(${expBias - 127}) 即可得精确结果。`,
    ],
    wrongHint: '使用正规数公式 (-1)^S × (1 + Fraction) × 2^(E - 127) 逐步计算。',
  };
}

export function checkQuestionAnswer(
  q: PracticeQuestion,
  userInput: string
): { correct: boolean; expected: string } {
  const expected = q.computeAnswer();
  const norm = q.normalizeInput ?? normDefault;
  return {
    correct: norm(userInput) === norm(expected),
    expected,
  };
}
