import java.sql.*;
public class Q6 { public static void main(String[] a) throws Exception {
  Connection c = DriverManager.getConnection("jdbc:mysql://"+a[0]+":"+a[1]+"/"+a[2], a[3], a[4]);
  ResultSet r = c.createStatement().executeQuery("select current_semester,count(*) from student_profiles group by 1");
  while(r.next()) System.out.println("sem="+r.getInt(1)+" count="+r.getInt(2));
  r = c.createStatement().executeQuery("select admission_year,count(*) from users where role='STUDENT' group by 1");
  while(r.next()) System.out.println("admYear="+r.getInt(1)+" count="+r.getInt(2));
}}
