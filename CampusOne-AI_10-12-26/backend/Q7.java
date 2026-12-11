import java.sql.*;
public class Q7 { public static void main(String[] a) throws Exception {
  Connection c = DriverManager.getConnection("jdbc:mysql://"+a[0]+":"+a[1]+"/"+a[2], a[3], a[4]);
  PreparedStatement p = c.prepareStatement("update student_profiles sp join users u on sp.user_id=u.id set sp.current_semester=5 where u.department_id=2 and sp.current_semester=3");
  System.out.println("updated: "+p.executeUpdate());
}}
