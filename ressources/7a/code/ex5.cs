using System;

/* =====================================================================
 * Exercice : sh(x) = somme pour n = 0 à l'infini de x^(2n+1) / (2n+1)!
 *                  = x + x^3/3! + x^5/5! + x^7/7! + ...
 *
 * _n = indice du dernier terme calculé (on somme de n = 0 à n = _n).
 *
 * Astuce pour les versions itératives : chaque terme se déduit du
 * précédent, sans recalculer de puissance ni de factorielle :
 *     terme(k) = terme(k-1) * x² / ((2k) * (2k+1))
 * ===================================================================== */

class Program
{
    /* =================================================================
     * Question 1 : itératif SANS boucle (affectations, tests, goto)
     * ================================================================= */
    static double shGoto(double _x, int _n)
    {
        double terme = _x;     // terme pour k = 0 : x^1 / 1! = x
        double somme = 0;
        int k = 0;

    debut:
        if (k > _n) goto fin;
        somme = somme + terme;
        k = k + 1;
        terme = terme * _x * _x / ((2 * k) * (2 * k + 1));
        goto debut;

    fin:
        return somme;
    }

    /* =================================================================
     * Question 2 : itératif AVEC une boucle
     * ================================================================= */
    static double shBoucle(double _x, int _n)
    {
        double terme = _x;
        double somme = 0;

        for (int k = 0; k <= _n; k++)
        {
            somme += terme;
            terme = terme * _x * _x / ((2 * k + 2) * (2 * k + 3));
        }
        return somme; 
    }

    /* =================================================================
     * Question 3 : récursif
     * sh(x, n) = sh(x, n-1) + x^(2n+1) / (2n+1)!
     * cas d'arrêt : sh(x, 0) = x
     * ================================================================= */
    static double shRecursif(double _x, int _n)
    {
        if (_n == 0)
            return _x;
        return shRecursif(_x, _n - 1) + Math.Pow(_x, 2 * _n + 1) / Factorielle(2 * _n + 1);
    }

    // Factorielle en double (un int déborde dès 13!)
    static double Factorielle(int p)
    {
        if (p <= 1)
            return 1;
        return p * Factorielle(p - 1);
    }

    /* =================================================================
     * Test : comparaison avec la fonction Math.Sinh de C#
     * ================================================================= */
    static void Main(string[] args)
    {
        Console.OutputEncoding = System.Text.Encoding.UTF8;

        double[] valeurs = { -3, -1, 0, 0.5, 1, 2, 5 };
        int n = 15;

        Console.WriteLine("Calcul de sh(x) avec n = " + n);
        Console.WriteLine();
        Console.WriteLine(String.Format("{0,6} | {1,18} | {2,18} | {3,18} | {4,18}",
            "x", "goto", "boucle", "récursif", "Math.Sinh"));
        Console.WriteLine(new string('-', 90));

        foreach (double x in valeurs)
        {
            Console.WriteLine(String.Format("{0,6} | {1,18:F12} | {2,18:F12} | {3,18:F12} | {4,18:F12}",
                x, shGoto(x, n), shBoucle(x, n), shRecursif(x, n), Math.Sinh(x)));
        }
    }
}

