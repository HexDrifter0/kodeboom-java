// Broken / fixed / wrong solutions per level (Spanish source), shared by the level and locale tests.
import { LEVELS } from '../src/levels';

const M = (body: string, pre = '', imp = '') => `${imp}public class Main {\n${pre}    public static void main(String[] args) {\n${body}    }\n}\n`;
const L0 = (s: string) => LEVELS.find((l) => l.id === s)!.starter;
const HEROE = L0('clases').split('public class Main')[0];
const CURAR = '    void curar(int n) {\n        vida += n;\n        if (vida > 10) {\n            vida = 10;\n        }\n    }\n';
const withCurar = (cur: string) => HEROE.replace('    int getVida()', `${cur}\n    int getVida()`);
const SHOP = L0('proyecto').split('    public static void main')[0];
const COMPRA_OK = '    static int comprar(int oro, String... nombres) {\n        for (String n : nombres) {\n            Objeto o = buscar(n);\n            if (o == null || o.precio > oro) {\n                throw new IllegalArgumentException("no te llega");\n            }\n            oro -= o.precio;\n        }\n        return oro;\n    }\n\n';
const COMPRA_BAD = '    static int comprar(int oro, String... nombres) {\n        for (String n : nombres) {\n            Objeto o = buscar(n);\n            if (o == null) {\n                throw new IllegalArgumentException("no existe");\n            }\n            oro -= o.precio;\n        }\n        return oro;\n    }\n\n';
const SHOP_MAIN = (pre: string, body: string) => `${SHOP}${pre}    public static void main(String[] args) {\n${body}    }\n}\n`;
const AL = 'import java.util.ArrayList;\n\n';
const HM = 'import java.util.HashMap;\n\n';

export const CASES: Record<string, { broken: string; fixed: string; wrong?: string }> = {
  hola: { broken: M('        System.out.println("Hola, mundo);\n'), fixed: M('        System.out.println("Hola, Kodeboom");\n'), wrong: M('        System.out.println("Hola Kodeboom");\n') },
  variables: {
    broken: M('        String nombre = "Boomy";\n        int vidas = 3\n        int oro = 10;\n        System.out.println(nombre + " " + vidas + " " + oro);\n'),
    fixed: M('        String nombre = "Boomy";\n        int vidas = 3;\n        int oro = 10;\n        oro += 5;\n        System.out.println(nombre + " " + vidas + " " + oro);\n'),
    wrong: M('        String nombre = "Boomy";\n        int vidas = 3;\n        int oro = 15;\n        System.out.println(nombre + " " + vidas + " " + oro);\n'),
  },
  tipos: {
    broken: M('        int puntos = "15";\n        int partidas = 2;\n        System.out.println("Media: " + puntos / partidas);\n'),
    fixed: M('        int puntos = 15;\n        int partidas = 2;\n        double media = (double) puntos / partidas;\n        System.out.println("Media: " + media);\n'),
    wrong: M('        int puntos = 15;\n        int partidas = 2;\n        double media = puntos / partidas;\n        System.out.println("Media: " + media);\n'),
  },
  texto: {
    broken: M('        String nombre = "Boomy";\n        System.out.println(nombre.lenght());\n'),
    fixed: M('        String nombre = "Boomy";\n        System.out.println(nombre.toUpperCase() + " tiene " + nombre.length() + " letras");\n'),
    wrong: M('        String nombre = "Boomy";\n        System.out.println("BOOMY tiene 5 letras");\n'),
  },
  decisiones: {
    broken: M('        int vidas = 0;\n        if (vidas = 0) {\n            System.out.println("Game over");\n        } else {\n            System.out.println("Sigue jugando");\n        }\n'),
    fixed: M('        int vidas = 1;\n        if (vidas == 0) {\n            System.out.println("Game over");\n        } else if (vidas == 1) {\n            System.out.println("Última vida");\n        } else {\n            System.out.println("Sigue jugando");\n        }\n'),
    wrong: M('        int vidas = 1;\n        if (vidas == 0) {\n            System.out.println("Game over");\n        } else {\n            System.out.println("Última vida");\n        }\n'),
  },
  bucles: {
    broken: M('        for (int i = 1; i <= 3; ) {\n            System.out.println("Ronda " + i);\n        }\n'),
    fixed: M('        int total = 0;\n        for (int i = 1; i <= 10; i++) {\n            total += i;\n        }\n        System.out.println("Total: " + total);\n'),
    wrong: M('        int total = 0;\n        for (int i = 1; i < 10; i++) {\n            total += i;\n        }\n        System.out.println("Total: " + total);\n'),
  },
  arrays: {
    broken: M('        int[] puntos = {120, 80, 300};\n        int i = 3;\n        System.out.println(puntos[i]);\n'),
    fixed: M('        int[] puntos = {120, 80, 300};\n        int record = 0;\n        for (int p : puntos) {\n            if (p > record) {\n                record = p;\n            }\n        }\n        System.out.println("Récord: " + record);\n'),
    wrong: M('        int[] puntos = {120, 80, 300};\n        int record = 0;\n        for (int p : puntos) {\n            record = p;\n            break;\n        }\n        System.out.println("Récord: " + record);\n'),
  },
  metodos: {
    broken: M('        System.out.println(doble());\n', '    static int doble(int n) {\n        return n * 2;\n    }\n\n'),
    fixed: M('        System.out.println(doble(21));\n', '    static int doble(int n) {\n        return n * 2;\n    }\n\n    static int area(int ancho, int alto) {\n        return ancho * alto;\n    }\n\n'),
    wrong: M('        System.out.println(doble(21));\n', '    static int doble(int n) {\n        return n * 2;\n    }\n\n    static int area(int ancho, int alto) {\n        return ancho + alto;\n    }\n\n'),
  },
  excepciones: {
    broken: M('        String texto = "diez";\n        int n = Integer.parseInt(texto);\n        System.out.println(n + 1);\n'),
    fixed: M('        String texto = "diez";\n        try {\n            int n = Integer.parseInt(texto);\n            System.out.println(n + 1);\n        } catch (NumberFormatException e) {\n            System.out.println("Eso no es un número");\n        }\n'),
    wrong: M('        String texto = "diez";\n        System.out.println("Eso no es un número");\n'),
  },
  listas: {
    broken: M('        ArrayList<Integer> puntos = new ArrayList<>();\n        puntos.add(120);\n        puntos.add(80);\n        puntos.add(300);\n        System.out.println(puntos.get(3));\n', '', AL),
    fixed: M('        ArrayList<Integer> puntos = new ArrayList<>();\n        puntos.add(120);\n        puntos.add(80);\n        puntos.add(300);\n        puntos.add(50);\n        int total = 0;\n        for (int p : puntos) {\n            total += p;\n        }\n        System.out.println("Total: " + total);\n', '', AL),
    wrong: M('        ArrayList<Integer> puntos = new ArrayList<>();\n        puntos.add(120);\n        puntos.add(80);\n        puntos.add(300);\n        int total = 0;\n        for (int p : puntos) {\n            total += p;\n        }\n        System.out.println("Total: " + total);\n', '', AL),
  },
  mapas: {
    broken: M('        HashMap<String, Integer> inv = new HashMap<>();\n        inv.put("espada", 1);\n        int pociones = inv.get("pocion");\n        System.out.println("Espadas: " + inv.get("espada") + pociones);\n', '', HM),
    fixed: M('        HashMap<String, Integer> inv = new HashMap<>();\n        String[] botin = {"oro", "gema", "oro"};\n        for (String cosa : botin) {\n            inv.put(cosa, inv.getOrDefault(cosa, 0) + 1);\n        }\n        System.out.println("Oro: " + inv.get("oro"));\n', '', HM),
    wrong: M('        HashMap<String, Integer> inv = new HashMap<>();\n        String[] botin = {"oro", "gema", "oro"};\n        for (String cosa : botin) {\n            inv.put(cosa, inv.getOrDefault(cosa, 1));\n        }\n        System.out.println("Oro: " + inv.get("oro"));\n', '', HM),
  },
  clases: {
    broken: `${HEROE}public class Main {\n    public static void main(String[] args) {\n        Heroe h = new Heroe("Boomy", 10);\n        h.vida = 99;\n        System.out.println(h.getVida());\n    }\n}\n`,
    fixed: `${withCurar(CURAR)}public class Main {\n    public static void main(String[] args) {\n        Heroe h = new Heroe("Boomy", 10);\n        h.recibir(3);\n        h.curar(5);\n        System.out.println(h.getVida());\n    }\n}\n`,
    wrong: `${withCurar('    void curar(int n) {\n        vida += n;\n    }\n')}public class Main {\n    public static void main(String[] args) {\n        Heroe h = new Heroe("Boomy", 10);\n        h.curar(5);\n        System.out.println(h.getVida());\n    }\n}\n`,
  },
  proyecto: {
    broken: SHOP_MAIN('', '        Objeto o = buscar("dragon");\n        System.out.println(o.nombre + " " + o.precio);\n'),
    fixed: SHOP_MAIN(COMPRA_OK, '        System.out.println(comprar(60, "espada", "escudo"));\n'),
    wrong: SHOP_MAIN(COMPRA_BAD, '        System.out.println(comprar(60, "espada", "escudo"));\n'),
  },
};
