import java.sql.*;
public class Q5 { public static void main(String[] a) throws Exception {
  Connection c = DriverManager.getConnection("jdbc:mysql://"+a[0]+":"+a[1]+"/"+a[2], a[3], a[4]);
  ResultSet r = c.createStatement().executeQuery("select id,code,name,semester from subjects where department_id=2 order by semester,code");
  while(r.next()) System.out.println(r.getLong(1)+" | "+r.getString(2)+" | "+r.getString(3)+" | sem="+r.getInt(4));
}}
