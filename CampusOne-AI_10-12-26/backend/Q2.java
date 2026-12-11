import java.sql.*;
public class Q2 { public static void main(String[] a) throws Exception {
  Connection c = DriverManager.getConnection("jdbc:mysql://"+a[0]+":"+a[1]+"/"+a[2], a[3], a[4]);
  Statement s = c.createStatement();
  ResultSet r = s.executeQuery("select count(*) from users where id=211"); r.next(); System.out.println("user211 exists: "+r.getInt(1));
  r = s.executeQuery("select staff_id,department_id,status from staff_department_access");
  while(r.next()) System.out.println("access: staff="+r.getLong(1)+" dept="+r.getLong(2)+" "+r.getString(3));
  r = s.executeQuery("select table_name,column_name,referenced_table_name from information_schema.key_column_usage where referenced_table_name='users' and table_schema='"+a[2]+"'");
  while(r.next()) System.out.println("FK: "+r.getString(1)+"."+r.getString(2)+" -> "+r.getString(3));
}}
