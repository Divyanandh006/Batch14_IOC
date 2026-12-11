import java.sql.*;
public class Q { public static void main(String[] a) throws Exception {
  Connection c = DriverManager.getConnection("jdbc:mysql://"+a[0]+":"+a[1]+"/"+a[2], a[3], a[4]);
  ResultSet r = c.createStatement().executeQuery("select id,email,role,credential_status,(initial_password_enc is not null) enc,created_at from users order by id");
  while(r.next()) System.out.println(r.getLong(1)+" | "+r.getString(2)+" | "+r.getString(3)+" | "+r.getString(4)+" | enc="+r.getBoolean(5)+" | "+r.getString(6));
}}
