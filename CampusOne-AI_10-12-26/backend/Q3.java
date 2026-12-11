import java.sql.*;
public class Q3 { public static void main(String[] a) throws Exception {
  Connection c = DriverManager.getConnection("jdbc:mysql://"+a[0]+":"+a[1]+"/"+a[2], a[3], a[4]);
  Statement s = c.createStatement();
  String[] qs = {
    "select count(*) from student_profiles",
    "select count(*) from student_profiles where primary_domain is not null",
    "select count(*) from internal_marks",
    "select count(*) from semester_marks",
    "select count(*) from attendance",
    "select count(distinct student_id) from attendance",
    "select count(*) from users where role='STUDENT' and account_status='ACTIVE'"
  };
  for(String q:qs){ ResultSet r=s.executeQuery(q); r.next(); System.out.println(q+" => "+r.getLong(1)); }
}}
