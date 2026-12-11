import java.sql.*;
public class Q4 { public static void main(String[] a) throws Exception {
  Connection c = DriverManager.getConnection("jdbc:mysql://"+a[0]+":"+a[1]+"/"+a[2], a[3], a[4]);
  ResultSet r = c.createStatement().executeQuery("select id,email,role,department_id,account_status from users where role in ('STAFF','HOD') order by id");
  while(r.next()) System.out.println(r.getLong(1)+" | "+r.getString(2)+" | "+r.getString(3)+" | dept="+r.getLong(4)+" | "+r.getString(5));
}}
