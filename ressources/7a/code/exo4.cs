using System;
using System.Collections.Generic;
using System.Reflection;

/* =====================================================================
 * Question 1 : déclaration des classes
 * Batiment, Hopital et HLM sont abstraites (classes grises du schéma).
 * Question 3 : implémentation de getSurface()
 *   - 230 m2 par service
 *   - 190 m2 par spécialité
 * ===================================================================== */

abstract class Batiment
{
    public const double SURFACE_SERVICE = 230.0;
    public const double SURFACE_SPECIALITE = 190.0;

    protected string Nom;

    public Batiment(string nom)
    {
        Nom = nom;
    }

    public string getNom()
    {
        return Nom;
    }

    public abstract double getSurface();

    public override string ToString()
    {
        return GetType().Name + " \"" + Nom + "\" : " + getSurface() + " m2";
    }
}

abstract class Hopital : Batiment
{
    public Hopital(string nom) : base(nom) { }
}

abstract class HLM : Batiment
{
    public HLM(string nom) : base(nom) { }
}

class H_Universitaire : Hopital
{
    private int NbServices;

    public H_Universitaire(string nom, int nbServices) : base(nom)
    {
        NbServices = nbServices;
    }

    public override double getSurface()
    {
        return NbServices * SURFACE_SERVICE;
    }
}

class H_Univ_Specialise : Hopital
{
    private int NbServices;
    private int NbSpecialites;

    public H_Univ_Specialise(string nom, int nbServices, int nbSpecialites) : base(nom)
    {
        NbServices = nbServices;
        NbSpecialites = nbSpecialites;
    }

    public override double getSurface()
    {
        return NbServices * SURFACE_SERVICE + NbSpecialites * SURFACE_SPECIALITE;
    }
}

class H_Specialise : Hopital
{
    private int NbSpecialites;

    public H_Specialise(string nom, int nbSpecialites) : base(nom)
    {
        NbSpecialites = nbSpecialites;
    }

    public override double getSurface()
    {
        return NbSpecialites * SURFACE_SPECIALITE;
    }
}

class Program
{
    /* =================================================================
     * Question 4 : surface totale des bâtiments pour l'assureur
     * (polymorphisme : chaque objet appelle son propre getSurface)
     * ================================================================= */
    static double SurfaceAssureur(List<Batiment> batiments)
    {
        double total = 0;
        foreach (Batiment b in batiments)
        {
            total += b.getSurface();
        }
        return total;
    }

    /* =================================================================
     * Question 5 : surface des bâtiments ayant des spécialités,
     * calculée par introspection (réflexion).
     * On ne teste PAS le type avec "is" : on regarde si la classe
     * de l'objet possède un attribut "NbSpecialites".
     * ================================================================= */
    static FieldInfo ChercherAttribut(Type type, string nom)
    {
        // NonPublic car l'attribut est private
        return type.GetField(nom, BindingFlags.Instance | BindingFlags.NonPublic | BindingFlags.Public);
    }

    static double SurfaceAvecSpecialites(List<Batiment> batiments)
    {
        double total = 0;
        foreach (Batiment b in batiments)
        {
            Type type = b.GetType();
            FieldInfo attr = ChercherAttribut(type, "NbSpecialites");
            if (attr != null)
            {
                // getSurface() appelée elle aussi par introspection
                MethodInfo m = type.GetMethod("getSurface");
                double surface = (double)m.Invoke(b, null);
                total += surface;
                Console.WriteLine("  - " + type.Name + " \"" + b.getNom()
                    + "\" a des spécialités -> " + surface + " m2");
            }
        }
        return total;
    }

    // Variante : uniquement la surface des spécialités (partie soumise aux normes)
    static double SurfaceDesSpecialites(List<Batiment> batiments)
    {
        double total = 0;
        foreach (Batiment b in batiments)
        {
            FieldInfo attr = ChercherAttribut(b.GetType(), "NbSpecialites");
            if (attr != null)
            {
                int nb = (int)attr.GetValue(b);
                total += nb * Batiment.SURFACE_SPECIALITE;
            }
        }
        return total;
    }

    /* =================================================================
     * Question 2 : création de la liste de bâtiments
     * ================================================================= */
    static void Main(string[] args)
    {
        Console.OutputEncoding = System.Text.Encoding.UTF8;

        List<Batiment> batiments = new List<Batiment>();

        batiments.Add(new H_Universitaire("CHU Nord", 12));
        batiments.Add(new H_Universitaire("CHU Sud", 8));

        batiments.Add(new H_Univ_Specialise("CHU Cardio", 6, 4));
        batiments.Add(new H_Univ_Specialise("CHU Neuro", 10, 3));

        batiments.Add(new H_Specialise("Clinique Ophtalmo", 5));
        batiments.Add(new H_Specialise("Institut Cancérologie", 7));

        Console.WriteLine("Liste des bâtiments :");
        foreach (Batiment b in batiments)
        {
            Console.WriteLine("  - " + b);
        }

        Console.WriteLine("\nQ4 : surface totale pour l'assureur = "
            + SurfaceAssureur(batiments) + " m2");

        Console.WriteLine("\nQ5 : bâtiments ayant des spécialités (introspection) :");
        Console.WriteLine("  Surface totale de ces bâtiments = "
            + SurfaceAvecSpecialites(batiments) + " m2");
        Console.WriteLine("  Dont surface occupée par les spécialités = "
            + SurfaceDesSpecialites(batiments) + " m2");
    }
}