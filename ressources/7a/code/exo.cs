

public class Personne{
    public String Nom;
    public String Prenom; 
    public Date DatedeNaissance; 
    public Personne (){}
    public String ToString (){return "";}
    public int Age (){return -1;}
}

public class Collaborateur : Personne{
    public String Poste;
    public DateTime DateEmbauche;
    public DateTime DateDepart; 
    public double Renumeration; 
    public String toString (){return"";}
    public Double Ancienete (); 
    public Boolean Present (); 
}

public class Stagiaire : Collaborateur {
    public String Ecole; 
}


