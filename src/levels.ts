// The Java course. Each level: working code -> break it on purpose -> fix it / build something.
import type { RunResult } from './java-core';
import { friendly } from './errors';

export interface Stage {
  goal: string;
  check?: string; // Java expression run after the learner's program (Main.x(...)); its text lands in result.check
  pass: (r: RunResult, code: string) => boolean;
  win: string;
  nudge?: (r: RunResult, code: string) => Nudge;
  nudges?: string[]; // hint texts (Spanish source; translated in locales/)
}
export type Nudge = { i: number; v?: Record<string, string | number> } | null;
const N = (i: number, v?: Record<string, string | number>): Nudge => ({ i, v });

// ---- code words per language (see the JS course for the idea) ----
// tok() translates Spanish words in code, inputs and expected outputs with the
// current language's map. Checks use the same map, so levels stay solvable.
let CODE: Record<string, string> = {};
let CODE_RE: RegExp | null = null;
export function setCodeMap(map: Record<string, string>): void {
  CODE = map;
  const keys = Object.keys(map).sort((a, b) => b.length - a.length).map((k) => k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  CODE_RE = keys.length ? new RegExp(`(?<![\\p{L}\\p{N}_])(?:${keys.join('|')})(?![\\p{L}\\p{N}_])`, 'gu') : null;
}
export const tok = (s: string): string => (CODE_RE ? s.replace(CODE_RE, (m) => CODE[m] ?? m) : s);

export interface Level {
  id: string;
  n: number;
  title: string;
  tag: string;
  learn: string[];
  starter: string;
  breakIt: Stage;
  fixIt: Stage;
  final?: boolean;
}

const kind = (r: RunResult) => (r.error ? friendly(r.error).kind : null);
const ok = (r: RunResult) => !r.error;
const outs = (r: RunResult) => r.logs.filter((l) => l.level === 'log').map((l) => l.text.trim());
const has = (r: RunResult, t: string) => outs(r).includes(t);
const last = (r: RunResult) => outs(r).at(-1);
export const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
const noComments = (c: string) => c.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');

const L = (o: Omit<Level, 'n'>) => o;

export const LEVELS: Level[] = [
  L({
    id: 'hola', title: 'Hola, Java', tag: 'System.out.println',
    learn: ['Todo programa Java vive dentro de una clase, `public class Main`, y arranca en `public static void main(String[] args)`. Lo de dentro de las llaves se ejecuta de arriba abajo.', '`System.out.println("hola");` saca texto por la consola. Los textos van entre comillas dobles y la línea acaba en punto y coma.'],
    starter: 'public class Main {\n    public static void main(String[] args) {\n        System.out.println("Hola, mundo");\n    }\n}\n',
    breakIt: {
      goal: 'Rómpelo: borra las comillas del final de "Hola, mundo" y dale a Ejecutar.',
      pass: (r) => kind(r) === 'unclosed-string',
      win: '¡Primer crash! Fíjate: Java ni lo ha ejecutado. Compila primero y te para antes de empezar.',
    },
    fixIt: {
      goal: 'Arréglalo y haz que la consola diga exactamente: Hola, Kodeboom',
      pass: (r) => ok(r) && has(r, tok('Hola, Kodeboom')),
      win: 'Tu primer programa en Java. El de Minecraft, Android y medio mundo bancario.',
      nudge: (r) => (ok(r) ? N(0) : null),
      nudges: ['Casi. Tiene que salir justo: Hola, Kodeboom'],
    },
  }),
  L({
    id: 'variables', title: 'Variables con tipo', tag: 'int String ;',
    learn: ['Al crear una variable le dices su tipo: `int vidas = 3;` o `String nombre = "Boomy";`. Después, para cambiarla, ya sin tipo: `vidas = 2;`', 'En Java casi cada línea acaba en `;`. Se te olvidará mil veces. Es normal.'],
    starter: 'public class Main {\n    public static void main(String[] args) {\n        String nombre = "Boomy";\n        int vidas = 3;\n        int oro = 10;\n        System.out.println(nombre + " " + vidas + " " + oro);\n    }\n}\n',
    breakIt: {
      goal: 'Rómpelo: borra el ; del final de la línea int vidas = 3;',
      pass: (r) => kind(r) === 'missing-semicolon',
      win: 'El error más famoso de Java. Ya lo has visto una vez: la próxima lo pillas en un segundo.',
    },
    fixIt: {
      goal: 'Arréglalo y súmale 5 al oro con oro = oro + 5; (o oro += 5;). La última línea tiene que decir: Boomy 3 15',
      pass: (r, c) => ok(r) && last(r) === tok('Boomy 3 15') && new RegExp(`\\b${tok('oro')}\\s*(=\\s*${tok('oro')}\\s*\\+|\\+=)`).test(noComments(c)),
      win: 'Crear con tipo, cambiar sin tipo. Así se mueven las variables en Java.',
      nudge: (r) => (!ok(r) ? null : last(r) === tok('Boomy 3 15') ? N(1) : N(0, { got: last(r) ?? '' })),
      nudges: ['La última línea dice "{got}". Tiene que decir: Boomy 3 15', 'Sale bien, pero cambia el oro sumando: oro = oro + 5; o oro += 5;'],
    },
  }),
  L({
    id: 'tipos', title: 'Tipos que no se mezclan', tag: 'int double',
    learn: ['`int` es un número entero, `double` uno con decimales, `String` un texto y `boolean` un sí/no.', 'Java no cuela un tipo por otro: `int puntos = "150";` no compila. Y ojo: `15 / 2` entre enteros da 7 (se comen los decimales). Con `15 / 2.0` da 7.5.'],
    starter: 'public class Main {\n    public static void main(String[] args) {\n        int puntos = 15;\n        int partidas = 2;\n        System.out.println("Media: " + puntos / partidas);\n    }\n}\n',
    breakIt: {
      goal: 'Rómpelo: cambia int puntos = 15; por int puntos = "15";',
      pass: (r) => kind(r) === 'incompatible',
      win: '"15" con comillas es un texto, no un número. Java lo pilla antes de ejecutar nada.',
    },
    fixIt: {
      goal: 'Arréglalo y guarda la media en una variable double media para que la consola diga: Media: 7.5',
      pass: (r, c) => ok(r) && has(r, tok('Media: 7.5')) && new RegExp(`double\\s+${tok('media')}\\b`).test(noComments(c)),
      win: 'Ya sabes por qué tu media salía 7: entero entre entero, entero. Un clásico de examen.',
      nudge: (r, c) => (!ok(r) ? null : has(r, tok('Media: 7.0')) ? N(0) : !new RegExp(`double\\s+${tok('media')}\\b`).test(noComments(c)) ? N(1) : N(2)),
      nudges: ['Sale 7.0: la división se hace entre enteros ANTES de guardarla. Divide entre 2.0, o convierte uno: (double) puntos / partidas.', 'Guárdalo en una variable: double media = ...;', 'Tiene que salir: Media: 7.5'],
    },
  }),
  L({
    id: 'texto', title: 'Textos con métodos', tag: 'String .length()',
    learn: ['Un `String` trae métodos: `nombre.length()` te dice cuántas letras tiene, `nombre.toUpperCase()` lo pasa a mayúsculas.', 'Los métodos se escriben en camelCase y llevan paréntesis, aunque no les pases nada: `length()`, no `length`.'],
    starter: 'public class Main {\n    public static void main(String[] args) {\n        String nombre = "Boomy";\n        System.out.println(nombre.length());\n    }\n}\n',
    breakIt: {
      goal: 'Rómpelo: escribe mal el método, cambia length() por lenght()',
      pass: (r) => kind(r) === 'undefined-method',
      win: 'Una letra cambiada y Java no encuentra el método. En el examen esto pasa más de lo que crees.',
    },
    fixIt: {
      goal: 'Arréglalo y haz que diga exactamente: BOOMY tiene 5 letras (con toUpperCase() y length(), sin escribir el 5 a mano)',
      pass: (r, c) => ok(r) && has(r, tok('BOOMY tiene 5 letras')) && /toUpperCase\s*\(/.test(noComments(c)) && /length\s*\(/.test(noComments(c)),
      win: 'Métodos de String dominados. charAt, substring y compañía funcionan igual.',
      nudge: (r, c) => (!ok(r) ? null : !/toUpperCase\s*\(/.test(noComments(c)) || !/length\s*\(/.test(noComments(c)) ? N(0) : N(1, { got: last(r) ?? '' })),
      nudges: ['Usa nombre.toUpperCase() y nombre.length() en vez de escribirlo a mano.', 'Sale "{got}". Tiene que salir: BOOMY tiene 5 letras'],
    },
  }),
  L({
    id: 'decisiones', title: 'Decisiones', tag: 'if else ==',
    learn: ['`if (vidas == 0) { ... } else { ... }`: si la condición es verdad, se ejecuta la primera parte; si no, la del else.', '`=` guarda un valor y `==` compara. Java es estricto y no te deja usar el que no toca dentro de un if.'],
    starter: 'public class Main {\n    public static void main(String[] args) {\n        int vidas = 0;\n        if (vidas == 0) {\n            System.out.println("Game over");\n        } else {\n            System.out.println("Sigue jugando");\n        }\n    }\n}\n',
    breakIt: {
      goal: 'Rómpelo: cambia el == del if por un solo =',
      pass: (r) => kind(r) === 'assign-in-if',
      win: 'En otros lenguajes este fallo se cuela y te vuelve loco. Java te lo para en la puerta.',
    },
    fixIt: {
      goal: 'Arréglalo, pon vidas = 1 y añade un else if para que con 1 vida diga: Última vida',
      pass: (r, c) => ok(r) && has(r, tok('Última vida')) && /else\s+if/.test(noComments(c)),
      win: 'if, else if, else. Con esto ya puedes hacer la lógica de cualquier juego.',
      nudge: (r, c) => (!ok(r) ? null : !/else\s+if/.test(noComments(c)) ? N(0) : N(1)),
      nudges: ['Te falta un else if (vidas == 1) { ... } entre el if y el else.', 'Con vidas = 1 tiene que salir: Última vida'],
    },
  }),
  L({
    id: 'bucles', title: 'Bucles', tag: 'for while',
    learn: ['`for (int i = 1; i <= 3; i++) { ... }` repite: empieza en 1, sigue mientras i <= 3, y suma 1 en cada vuelta.', 'Si nada cambia la condición, el bucle no acaba nunca. Kodeboom lo corta para que no se te cuelgue el navegador.'],
    starter: 'public class Main {\n    public static void main(String[] args) {\n        for (int i = 1; i <= 3; i++) {\n            System.out.println("Ronda " + i);\n        }\n    }\n}\n',
    breakIt: {
      goal: 'Rómpelo: borra el i++ del for (deja el ; de antes) y dale a Ejecutar.',
      pass: (r) => kind(r) === 'output' || kind(r) === 'timeout',
      win: '¡Bucle infinito! i se queda en 1 para siempre. Sin el freno de Kodeboom, adiós pestaña.',
    },
    fixIt: {
      goal: 'Arréglalo: suma con un for los números del 1 al 10 en una variable total y que diga: Total: 55',
      pass: (r, c) => ok(r) && has(r, tok('Total: 55')) && /\b(for|while)\b/.test(noComments(c)) && !/55/.test(noComments(c)),
      win: 'El for es el pan de cada día. Lo vas a escribir miles de veces.',
      nudge: (r) => (ok(r) ? N(0, { got: last(r) ?? '' }) : null),
      nudges: ['Sale "{got}". ¿Llega i hasta el 10? Usa i <= 10. Tiene que salir: Total: 55'],
    },
  }),
  L({
    id: 'arrays', title: 'Arrays', tag: 'int[] .length',
    learn: ['`int[] puntos = {120, 80, 300};` guarda varios valores. `puntos[0]` es el primero: se cuenta desde 0.', '`puntos.length` te dice cuántos hay, y `for (int p : puntos)` los recorre uno a uno. Un array no cambia de tamaño.'],
    starter: 'public class Main {\n    public static void main(String[] args) {\n        int[] puntos = {120, 80, 300};\n        int i = 2;\n        System.out.println(puntos[i]);\n    }\n}\n',
    breakIt: {
      goal: 'Rómpelo: cambia int i = 2; por int i = 3; y pide una posición que no existe.',
      pass: (r) => kind(r) === 'array-index',
      win: 'ArrayIndexOutOfBoundsException: el nombre más largo de la historia para "ahí no hay nada".',
    },
    fixIt: {
      goal: 'Arréglalo: recorre el array con un for y saca la puntuación más alta, que diga: Récord: 300',
      pass: (r, c) => ok(r) && has(r, tok('Récord: 300')) && /\bfor\b/.test(noComments(c)) && !/"[^"]*300/.test(noComments(c)),
      win: 'Recorrer y quedarte con el mejor. Así funciona cualquier ranking.',
      nudge: (r, c) => (!ok(r) ? null : !/\bfor\b/.test(noComments(c)) ? N(0) : N(1, { got: last(r) ?? '' })),
      nudges: ['Usa un for para recorrer puntos y guarda el mayor en una variable (if (p > record) record = p;).', 'Sale "{got}". Tiene que salir: Récord: 300'],
    },
  }),
  L({
    id: 'metodos', title: 'Métodos', tag: 'static int',
    learn: ['Un método es un trozo de código con nombre: `static int doble(int n) { return n * 2; }`. El `int` de delante es lo que devuelve.', 'Para usarlo le pasas lo que pide: `doble(21)`. Si pide un parámetro y no le pasas ninguno, no compila.'],
    starter: 'public class Main {\n    static int doble(int n) {\n        return n * 2;\n    }\n\n    public static void main(String[] args) {\n        System.out.println(doble(21));\n    }\n}\n',
    breakIt: {
      goal: 'Rómpelo: llama a doble() sin pasarle nada.',
      pass: (r) => kind(r) === 'wrong-args',
      win: 'Java mira que cada llamada encaje con la firma del método. Nada de sorpresas en tiempo de ejecución.',
    },
    fixIt: {
      goal: 'Arréglalo y crea static int area(int ancho, int alto) que devuelva ancho por alto. Lo pruebo con area(7, 6).',
      check: 'Main.area(7, 6)',
      pass: (r) => ok(r) && r.check === '42',
      win: 'Métodos con parámetros y return. La base de todo lo que viene.',
      nudge: (r) => (ok(r) ? N(0, { got: String(r.check ?? '') }) : null),
      nudges: ['area(7, 6) devuelve {got}. Tiene que devolver 42 (ancho * alto).'],
    },
  }),
  L({
    id: 'excepciones', title: 'Excepciones', tag: 'try catch',
    learn: ['Cuando algo sale mal en marcha, Java lanza una excepción y el programa para. `Integer.parseInt("42")` convierte texto en número, pero con "diez" explota.', '`try { ... } catch (NumberFormatException e) { ... }` atrapa el golpe: si lo de dentro del try falla, se ejecuta el catch y el programa sigue.'],
    starter: 'public class Main {\n    public static void main(String[] args) {\n        String texto = "42";\n        int n = Integer.parseInt(texto);\n        System.out.println(n + 1);\n    }\n}\n',
    breakIt: {
      goal: 'Rómpelo: cambia "42" por "diez".',
      pass: (r) => kind(r) === 'number-format',
      win: 'NumberFormatException. Compila perfecto y revienta en marcha: lo peor de los dos mundos.',
    },
    fixIt: {
      goal: 'Arréglalo sin quitar "diez": mete el parseInt en un try/catch que diga: Eso no es un número',
      pass: (r, c) => ok(r) && has(r, tok('Eso no es un número')) && /\btry\b/.test(noComments(c)) && /\bcatch\b/.test(noComments(c)) && c.includes(`"${tok('diez')}"`),
      win: 'Programas que no se caen al primer dato raro. Eso es lo que separa un ejercicio de una app.',
      nudge: (r, c) => (!ok(r) ? null : !/\btry\b/.test(noComments(c)) ? N(0) : N(1)),
      nudges: ['Pon try { ... } alrededor del parseInt y un catch (NumberFormatException e) { ... } detrás.', 'En el catch tiene que salir: Eso no es un número'],
    },
  }),
  L({
    id: 'listas', title: 'Listas que crecen', tag: 'ArrayList',
    learn: ['`ArrayList<Integer> puntos = new ArrayList<>();` es una lista que crece: `puntos.add(50)` mete uno más. Se importa con `import java.util.ArrayList;`', '`puntos.get(0)` saca el primero y `puntos.size()` dice cuántos hay. En la lista va Integer, no int: los genéricos solo aceptan clases.'],
    starter: 'import java.util.ArrayList;\n\npublic class Main {\n    public static void main(String[] args) {\n        ArrayList<Integer> puntos = new ArrayList<>();\n        puntos.add(120);\n        puntos.add(80);\n        puntos.add(300);\n        System.out.println(puntos.get(2));\n    }\n}\n',
    breakIt: {
      goal: 'Rómpelo: pide puntos.get(3).',
      pass: (r) => kind(r) === 'list-index',
      win: 'Mismo error que con el array, distinto nombre. Tres cosas = posiciones 0, 1 y 2.',
    },
    fixIt: {
      goal: 'Arréglalo: añade un 50 con add y suma toda la lista con un for, que diga: Total: 550',
      pass: (r, c) => ok(r) && has(r, tok('Total: 550')) && /\.add\s*\(\s*50\s*\)/.test(noComments(c)) && /\bfor\b/.test(noComments(c)),
      win: 'ArrayList: lo que vas a usar en el 90% de tus programas Java.',
      nudge: (r, c) => (!ok(r) ? null : !/\.add\s*\(\s*50\s*\)/.test(noComments(c)) ? N(0) : !/\bfor\b/.test(noComments(c)) ? N(1) : N(2, { got: last(r) ?? '' })),
      nudges: ['Te falta puntos.add(50);', 'Suma con un for: for (int p : puntos) { total += p; }', 'Sale "{got}". Tiene que salir: Total: 550'],
    },
  }),
  L({
    id: 'mapas', title: 'Mapas', tag: 'HashMap',
    learn: ['Un `HashMap<String, Integer>` guarda pares clave → valor: `inv.put("espada", 1)` y `inv.get("espada")` te da 1.', 'Si la clave no está, `get` devuelve `null`. Y meter un null en un int revienta. `inv.getOrDefault("pocion", 0)` te da 0 en vez de null.'],
    starter: 'import java.util.HashMap;\n\npublic class Main {\n    public static void main(String[] args) {\n        HashMap<String, Integer> inv = new HashMap<>();\n        inv.put("espada", 1);\n        int espadas = inv.get("espada");\n        System.out.println("Espadas: " + espadas);\n    }\n}\n',
    breakIt: {
      goal: 'Rómpelo: añade int pociones = inv.get("pocion"); (no hay pociones en el mapa).',
      pass: (r) => kind(r) === 'null-pointer',
      win: 'NullPointerException, el error más visto de Java. El de las mil y una noches en Stack Overflow.',
    },
    fixIt: {
      goal: 'Arréglalo con getOrDefault y cuenta el botín: recorre String[] botin = {"oro", "gema", "oro"} sumando 1 a cada cosa en el mapa, y que diga: Oro: 2',
      pass: (r, c) => ok(r) && has(r, tok('Oro: 2')) && /getOrDefault|merge/.test(noComments(c)) && /\bfor\b/.test(noComments(c)),
      win: 'Contar cosas con un mapa. Lo usarás para votos, inventarios, palabras... de todo.',
      nudge: (r, c) => (!ok(r) ? null : !/getOrDefault|merge/.test(noComments(c)) ? N(0) : N(1, { got: last(r) ?? '' })),
      nudges: ['Para sumar sin null: inv.put(cosa, inv.getOrDefault(cosa, 0) + 1);', 'Sale "{got}". Tiene que salir: Oro: 2'],
    },
  }),
  L({
    id: 'clases', title: 'Clases y objetos', tag: 'class private',
    learn: ['Una clase es un molde: `class Heroe { private int vida; ... }`. Con `new Heroe("Boomy", 10)` creas un objeto de ese molde.', '`private` significa que solo la propia clase toca ese dato. Desde fuera se usa con métodos, como `h.recibir(3)` o `h.getVida()`.'],
    starter: 'class Heroe {\n    private String nombre;\n    private int vida;\n\n    Heroe(String nombre, int vida) {\n        this.nombre = nombre;\n        this.vida = vida;\n    }\n\n    void recibir(int danio) {\n        vida -= danio;\n    }\n\n    int getVida() {\n        return vida;\n    }\n}\n\npublic class Main {\n    public static void main(String[] args) {\n        Heroe h = new Heroe("Boomy", 10);\n        h.recibir(3);\n        System.out.println(h.getVida());\n    }\n}\n',
    breakIt: {
      goal: 'Rómpelo: desde main, cambia la vida a pelo con h.vida = 99;',
      pass: (r) => kind(r) === 'private-access',
      win: 'Encapsulación: la clase no deja que nadie le toque la vida por la puerta de atrás. Ni tú.',
    },
    fixIt: {
      goal: 'Arréglalo y añade a Heroe un método void curar(int n) que sume vida sin pasar nunca de 10. Lo pruebo con varios héroes.',
      check: '(new Object() { int kb() { Heroe x = new Heroe("a", 4); x.curar(3); Heroe y = new Heroe("b", 8); y.curar(5); return x.getVida() * 100 + y.getVida(); } }).kb()',
      pass: (r) => ok(r) && r.check === '710',
      win: 'Objetos con sus reglas dentro. Así se construyen los programas Java de verdad.',
      nudge: (r) => (ok(r) ? N(0) : null),
      nudges: ['curar tiene que sumar n a vida y, si pasa de 10, dejarla en 10 (if (vida > 10) vida = 10;).'],
    },
  }),
  L({
    id: 'proyecto', title: 'Proyecto: la tienda del héroe', tag: 'todo junto', final: true,
    learn: ['Proyecto final: una tienda con clases, listas, métodos y excepciones. Todo lo que has roto hasta ahora, junto.', '`buscar` devuelve el objeto o null si no existe. Tu trabajo: que `comprar` sea a prueba de bombas.'],
    starter: 'import java.util.List;\n\nclass Objeto {\n    String nombre;\n    int precio;\n\n    Objeto(String nombre, int precio) {\n        this.nombre = nombre;\n        this.precio = precio;\n    }\n}\n\npublic class Main {\n    static List<Objeto> tienda = List.of(new Objeto("espada", 30), new Objeto("pocion", 5), new Objeto("escudo", 20));\n\n    static Objeto buscar(String nombre) {\n        for (Objeto o : tienda) {\n            if (o.nombre.equals(nombre)) {\n                return o;\n            }\n        }\n        return null;\n    }\n\n    public static void main(String[] args) {\n        Objeto o = buscar("espada");\n        System.out.println(o.nombre + " " + o.precio);\n    }\n}\n',
    breakIt: {
      goal: 'Rómpelo: busca algo que la tienda no tiene, como "dragon".',
      pass: (r) => kind(r) === 'null-pointer',
      win: 'buscar devolvió null y o.nombre explotó. Ahora haz que la tienda no se caiga.',
    },
    fixIt: {
      goal: 'Crea static int comprar(int oro, String... nombres): resta el precio de cada objeto y devuelve el oro que queda. Si un objeto no existe o no te llega el oro, lanza una excepción (throw new IllegalArgumentException("no te llega")).',
      check: '(new Object() { String kb() { String s = Main.comprar(60, "espada", "escudo") + ","; try { Main.comprar(20, "espada"); s += "no"; } catch (RuntimeException e) { s += "si"; } try { Main.comprar(99, "dragon"); s += ",no"; } catch (RuntimeException e) { s += ",si"; } return s; } }).kb()',
      pass: (r, c) => ok(r) && r.check === '10,si,si' && /\bthrow\s+new\b/.test(noComments(c)),
      win: '¡Proyecto terminado! Has roto Java de todas las formas y lo has arreglado siempre. Ya hablas Java.',
      nudge: (r) => {
        if (!r.error && r.check === undefined) return null;
        if (r.error && /comprar/.test(r.error.message)) return N(0);
        const c = String(r.check ?? '').split(',');
        if (c[0] !== '10') return N(1, { got: c[0] ?? '' });
        if (c[1] !== 'si') return N(2);
        return N(3);
      },
      nudges: ['Falta static int comprar(int oro, String... nombres).', 'comprar(60, "espada", "escudo") da {got}. Tiene que dar 10 (60 - 30 - 20).', 'Con 20 de oro y una espada (30) tiene que lanzar una excepción.', 'Si el objeto no existe (dragon), tiene que lanzar una excepción en vez de reventar con null.'],
    },
  }),
].map((l, i) => ({ ...l, n: i + 1 }));

// ---- translation overlay ----
export interface LevelText {
  title: string;
  tag: string;
  learn: string[];
  breakGoal: string;
  breakWin: string;
  fixGoal: string;
  fixWin: string;
  breakNudges?: string[];
  fixNudges?: string[];
}
export type LevelsPack = Record<string, LevelText>;

export function textOf(l: Level): LevelText {
  return {
    title: l.title, tag: l.tag, learn: l.learn,
    breakGoal: l.breakIt.goal, breakWin: l.breakIt.win, fixGoal: l.fixIt.goal, fixWin: l.fixIt.win,
    ...(l.breakIt.nudges ? { breakNudges: l.breakIt.nudges } : {}),
    ...(l.fixIt.nudges ? { fixNudges: l.fixIt.nudges } : {}),
  };
}

export function localizeLevels(pack: LevelsPack | null, code: Record<string, string>): Level[] {
  setCodeMap(code);
  return LEVELS.map((l) => {
    const t = pack?.[l.id] ?? textOf(l);
    const st = (s: Stage, goal: string, win: string, nudges?: string[]): Stage => ({
      ...s, goal, win, check: s.check && tok(s.check), nudges: nudges ?? s.nudges,
    });
    return {
      ...l, title: t.title, tag: t.tag, learn: t.learn, starter: tok(l.starter),
      breakIt: st(l.breakIt, t.breakGoal, t.breakWin, t.breakNudges),
      fixIt: st(l.fixIt, t.fixGoal, t.fixWin, t.fixNudges),
    };
  });
}

export function nudgeText(st: Stage, n: Nudge): string | null {
  if (!n) return null;
  const s = st.nudges?.[n.i];
  return s ? s.replace(/\{(\w+)\}/g, (m, k: string) => (n.v && k in n.v ? String(n.v[k]) : m)) : null;
}
