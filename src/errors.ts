// Friendly "colega" error engine for Java: maps real javac / JVM exceptions to a friendly line + hint.
// The real error is always shown too (small), so people learn to read it.

export interface RawError {
  name: string;
  message: string;
  line?: number;
}

export interface FriendlyError {
  kind: string;
  title: string;
  hint: string;
  real: string;
  line?: number;
}

type M = RegExpMatchArray | null;
interface Rule {
  kind: string;
  test: (e: RawError) => RegExpMatchArray | boolean | null;
  vars?: (m: M, e: RawError) => Record<string, string>;
}

export interface ErrText {
  title: string;
  hint: string;
  [variant: string]: string;
}
export type ErrPack = Record<string, ErrText>;

// Spanish is the source. Other languages come in through setErrorPack().
export const ES_ERRORS: ErrPack = {
  timeout: { title: 'Boom. Tu programa se ha quedado colgado y he tenido que pararlo.', hint: 'Lo normal: un while o un for que nunca acaba. ¿Cambia la variable de la condición en cada vuelta?' },
  output: { title: 'Tu programa está escribiendo sin parar. He cortado la manguera.', hint: 'Seguramente un bucle con un println dentro que no acaba nunca (¿te falta el i++?).' },
  'stack-overflow': { title: 'Un método que se llama a sí mismo sin parar. Se ha llenado la pila (StackOverflowError).', hint: 'Todo método recursivo necesita un caso en el que NO se llama a sí mismo (if (n <= 1) return 1;).' },
  'missing-main': { title: 'No encuentro la clase Main. El programa arranca en public class Main { public static void main(String[] args) { ... } }.', hint: 'Deja la clase con el nombre Main, tal cual, con su método main dentro.' },
  'not-available': { title: 'Eso no está disponible en Kodeboom.', hint: 'Aquí tienes el Java de clase: java.lang, java.util y compañía. Las puertas traseras al navegador (org.teavm) y los escapes \\u están cerrados.' },
  'unclosed-string': { title: 'Te has dejado unas comillas abiertas. Un texto empieza con " y acaba con ".', hint: 'Busca el texto de esa línea y cierra las comillas.' },
  'missing-semicolon': { title: 'Falta un punto y coma. En Java casi cada línea acaba en ;', hint: 'Mira el final de la línea marcada (o la de justo antes) y pon el ;' },
  'unclosed-paren': { title: 'Has abierto un paréntesis y no lo cierras.', hint: 'Cada ( necesita su ). Mira el final de la línea marcada.' },
  'unclosed-brace': { title: 'Se ha acabado el archivo y queda una llave { sin cerrar.', hint: 'Cada { necesita su }. Cuenta las de la clase, el método, el if y el for.' },
  syntax: { title: 'Java no entiende cómo está escrita esa línea.', hint: 'Suele ser algo que sobra o falta: un punto y coma, un paréntesis, una llave. El mensaje de abajo dice qué esperaba.' },
  'assign-in-if': { title: 'En el if has puesto = (guardar) en vez de == (comparar).', hint: 'Para preguntar "¿es igual?" se usan dos: if (x == 1) {' },
  'not-boolean': { title: 'Un if o un while necesita un sí o un no (boolean), y le estás dando un {got}.', hint: 'Pon una comparación: x > 0, x == 3, texto.isEmpty()...' },
  incompatible: { title: 'Ahí va un {want}, y le estás dando un {got}. Java no convierte eso solo.', hint: 'Los tipos en Java no se negocian. Para texto a número: Integer.parseInt(t). Para número a texto: String.valueOf(n) o "" + n.' },
  lossy: { title: 'Intentas meter un {got} en un {want} y se perderían datos (los decimales, por ejemplo).', hint: 'Si de verdad quieres cortar, conviértelo a mano: (int) x. Si no, usa double.' },
  'string-case': { title: 'string no existe en Java. Es String, con S mayúscula.', hint: 'Los tipos de clase van con mayúscula: String, Integer, ArrayList. Los básicos, con minúscula: int, double, boolean.' },
  'undefined-var': { title: 'Estás usando {name}, pero no existe (o no lo has escrito igual).', hint: 'Mira cómo se escribe. En Java las mayúsculas cuentan: vidas no es Vidas. Y una variable solo vive dentro de las llaves donde la creas.' },
  'undefined-method': { title: 'El método {name}() no existe (o no lo has escrito igual).', hint: 'Mira cómo se escribe, letra a letra. Los métodos van en camelCase: toUpperCase, length, charAt.' },
  'undefined-class': { title: 'Java no conoce ningún tipo que se llame {name}.', hint: 'Mira cómo se escribe (con mayúscula). Si es de java.util, impórtalo arriba: import java.util.{name};' },
  'wrong-args': { title: 'A {fn}() no le estás pasando lo que pide.', hint: 'Mira la firma del método: cuántos parámetros tiene, de qué tipo y en qué orden.' },
  'missing-return': { title: 'El método promete devolver algo y hay un camino en el que no devuelve nada.', hint: 'Mira el final del método: le falta un return. Si no tiene que devolver nada, pon void.' },
  'already-defined': { title: 'Ya tienes una variable que se llama {name}. No puedes crearla dos veces.', hint: 'Para cambiarla, quita el tipo de delante: {name} = ...; (sin int, sin String).' },
  'not-initialized': { title: 'Usas {name} antes de darle ningún valor.', hint: 'Dale un valor al crearla: int {name} = 0;' },
  'final-assign': { title: '{name} es final: no se puede cambiar después de darle valor.', hint: 'Si tiene que cambiar, quita el final.' },
  'private-access': { title: '{name} es private en {cls}: desde fuera no se puede tocar.', hint: 'Esa es la idea: la clase protege sus datos. Usa un método de {cls} (un getter, o uno que haga el cambio).' },
  unreachable: { title: 'Ese código no se va a ejecutar nunca: está después de un return, un break o un bucle infinito.', hint: 'Bórralo o muévelo antes.' },
  'non-static': { title: 'Llamas a {name} desde main, que es static, pero {name} no lo es.', hint: 'Ponle static (static int {name}(...)) o crea un objeto y llámalo desde él.' },
  'unreported-exception': { title: 'Ese código puede lanzar una {name}, y Java te obliga a decir qué haces con ella.', hint: 'Mételo en un try { ... } catch ({name} e) { ... }, o añade throws {name} al método.' },
  'bad-operand': { title: 'No se puede usar {op} entre un {a} y un {b}.', hint: 'Mira los tipos de los dos lados. Para comparar textos usa a.equals(b).' },
  'array-index': { title: 'Has pedido una posición que no existe en el array.', hint: 'Las posiciones empiezan en 0: con 3 cosas son 0, 1 y 2. array.length te dice cuántas hay.' },
  'list-index': { title: 'Has pedido una posición que no existe en la lista.', hint: 'Las posiciones empiezan en 0: con 3 cosas son 0, 1 y 2. lista.size() te dice cuántas hay.' },
  'string-index': { title: 'Has pedido una letra que no existe en ese texto.', hint: 'Las letras empiezan en 0: "hola" tiene 0, 1, 2 y 3. texto.length() te dice cuántas hay.' },
  'null-pointer': { title: 'NullPointerException: estás usando algo que vale null. Es como abrir un cajón que no existe.', hint: 'Mira qué vale null en esa línea. Un get() de un HashMap con una clave que no está devuelve null: usa getOrDefault.' },
  'div-zero': { title: 'Has dividido entre cero. Ni Java, ni tu profe de mates.', hint: 'Antes de dividir, comprueba que el divisor no es 0.' },
  'number-format': { title: 'Integer.parseInt no puede convertir "{text}" en un número.', hint: 'Solo funciona con dígitos, como "42". Si el texto puede venir mal, mételo en un try/catch (NumberFormatException e).' },
  exception: { title: 'Tu programa ha lanzado una {name}: "{msg}".', hint: 'Una excepción sin atrapar para el programa en seco. Mira qué la provoca, o atrápala con try/catch.' },
  unknown: { title: 'Algo raro ha pasado y ni yo sé muy bien qué. Pasa hasta en las mejores familias.', hint: 'Deshaz lo último que cambiaste y prueba otra vez.' },
};

let TEXT: ErrPack = ES_ERRORS;
export function setErrorPack(p: ErrPack): void {
  TEXT = p;
}
const fillT = (s: string, v: Record<string, string>) => s.replace(/\{(\w+)\}/g, (x, k: string) => v[k] ?? x);
const g1 = (k: string) => (m: M) => ({ [k]: m?.[1] ?? '' });
const comp = (re: RegExp) => (e: RawError) => (e.name === 'CompileError' ? e.message.match(re) : null);
const rt = (re: RegExp) => (e: RawError) => (e.name === 'Exception' ? e.message.match(re) : null);
// javac writes full names (java.lang.String); people write String.
const short = (t = '') => t.replace(/\bjava\.(?:lang|util)\.(\w+)/g, '$1');

export const RULES: Rule[] = [
  { kind: 'timeout', test: (e) => e.name === 'Timeout' },
  { kind: 'output', test: (e) => e.name === 'Output' },
  { kind: 'missing-main', test: comp(/location: class KbRun|duplicate class/) },
  { kind: 'not-available', test: comp(/^kodeboom: not available/) },
  { kind: 'unclosed-string', test: comp(/unclosed (?:string|character) literal|unclosed text block/) },
  { kind: 'missing-semicolon', test: comp(/^';' expected/) },
  { kind: 'unclosed-paren', test: comp(/^'\)' expected|^'\)' or ',' expected/) },
  { kind: 'unclosed-brace', test: comp(/reached end of file while parsing/) },
  { kind: 'assign-in-if', test: comp(/incompatible types: int cannot be converted to boolean/) },
  { kind: 'not-boolean', test: comp(/incompatible types: (\S+) cannot be converted to boolean/), vars: (m) => ({ got: short(m?.[1]) }) },
  { kind: 'lossy', test: comp(/possible lossy conversion from (\S+) to (\S+)/), vars: (m) => ({ got: short(m?.[1]), want: short(m?.[2]) }) },
  { kind: 'incompatible', test: comp(/incompatible types: (\S+) cannot be converted to (\S+)/), vars: (m) => ({ got: short(m?.[1]), want: short(m?.[2]) }) },
  { kind: 'string-case', test: comp(/cannot find symbol\s+symbol:\s+class string\b/) },
  { kind: 'undefined-var', test: comp(/cannot find symbol\s+symbol:\s+variable (\w+)/), vars: g1('name') },
  { kind: 'undefined-method', test: comp(/cannot find symbol\s+symbol:\s+method (\w+)/), vars: g1('name') },
  { kind: 'undefined-class', test: comp(/cannot find symbol\s+symbol:\s+class (\w+)/), vars: g1('name') },
  { kind: 'wrong-args', test: comp(/(?:method|constructor) (\w+) in (?:class|record) \w+ cannot be applied to given types|no suitable (?:method|constructor) found for (\w+)/), vars: (m) => ({ fn: m?.[1] ?? m?.[2] ?? '' }) },
  { kind: 'missing-return', test: comp(/missing return statement/) },
  { kind: 'already-defined', test: comp(/variable (\w+) is already defined/), vars: g1('name') },
  { kind: 'not-initialized', test: comp(/variable (\w+) might not have been initialized/), vars: g1('name') },
  { kind: 'final-assign', test: comp(/cannot assign a value to final variable (\w+)/), vars: g1('name') },
  { kind: 'private-access', test: comp(/(\w+)(?:\([^)]*\))? has private access in (\w+)/), vars: (m) => ({ name: m?.[1] ?? '', cls: m?.[2] ?? '' }) },
  { kind: 'unreachable', test: comp(/unreachable statement/) },
  { kind: 'non-static', test: comp(/non-static (?:method|variable) (\w+)/), vars: g1('name') },
  { kind: 'unreported-exception', test: comp(/unreported exception (?:[\w.]+\.)?(\w+)/), vars: g1('name') },
  { kind: 'bad-operand', test: comp(/bad operand types for binary operator '([^']+)'\s+first type:\s+(\S+)\s+second type:\s+(\S+)/), vars: (m) => ({ op: m?.[1] ?? '', a: short(m?.[2]), b: short(m?.[3]) }) },
  { kind: 'syntax', test: (e) => e.name === 'CompileError' && /expected|illegal start|not a statement|class, interface|unclosed comment/.test(e.message) },
  { kind: 'stack-overflow', test: rt(/StackOverflowError/) },
  { kind: 'array-index', test: rt(/ArrayIndexOutOfBoundsException/) },
  { kind: 'string-index', test: rt(/StringIndexOutOfBoundsException/) },
  { kind: 'list-index', test: rt(/IndexOutOfBoundsException/) },
  { kind: 'null-pointer', test: rt(/NullPointerException/) },
  { kind: 'div-zero', test: rt(/ArithmeticException/) },
  { kind: 'number-format', test: rt(/NumberFormatException(?:: .*?(?:radix \d+: |For input string: ")?([^"]*)"?)?$/), vars: g1('text') },
  { kind: 'exception', test: rt(/^(?:[\w$]+\.)*([\w$]+)(?:: (.*))?$/s), vars: (m) => ({ name: m?.[1] ?? '', msg: (m?.[2] ?? '').split('\n')[0] }) },
];

export function friendly(e: RawError): FriendlyError {
  const real = e.name === 'Timeout' ? 'timeout' : e.name === 'Exception' ? `Exception in thread "main" ${e.message}` : e.message || e.name;
  for (const r of RULES) {
    const res = r.test(e);
    if (res) {
      const mm = typeof res === 'object' ? res : null;
      const v = r.vars?.(mm, e) ?? {};
      const t = TEXT[r.kind] ?? ES_ERRORS[r.kind];
      return { kind: r.kind, title: fillT(t.title, v), hint: fillT(t.hint, v), real, line: e.line };
    }
  }
  const u = TEXT.unknown ?? ES_ERRORS.unknown;
  return { kind: 'unknown', title: u.title, hint: u.hint, real, line: e.line };
}
