package models;

import java.util.ArrayList;
import java.util.List;

public class Student {
    private String id;
    private String password;
    private String name;
    private String department;
    private String deptCode;
    private String email;
    private String phone;
    private String semester;
    private int enrollmentYear;
    private String avatar;
    private String advisor;
    private String status;
    private double attendance;
    private int totalCredits;
    private double cgpa;
    private List<Grade> grades;

    public Student(String id, String password, String name, String department, String deptCode,
                   String email, String phone, String semester, int enrollmentYear,
                   String avatar, String advisor, String status, double attendance,
                   int totalCredits, double cgpa) {
        this.id = id;
        this.password = password;
        this.name = name;
        this.department = department;
        this.deptCode = deptCode;
        this.email = email;
        this.phone = phone;
        this.semester = semester;
        this.enrollmentYear = enrollmentYear;
        this.avatar = avatar;
        this.advisor = advisor;
        this.status = status;
        this.attendance = attendance;
        this.totalCredits = totalCredits;
        this.cgpa = cgpa;
        this.grades = new ArrayList<>();
    }

    public String getId() { return id; }
    public String getPassword() { return password; }
    public String getName() { return name; }
    public String getDepartment() { return department; }
    public String getDeptCode() { return deptCode; }
    public String getEmail() { return email; }
    public String getPhone() { return phone; }
    public String getSemester() { return semester; }
    public int getEnrollmentYear() { return enrollmentYear; }
    public String getAvatar() { return avatar; }
    public String getAdvisor() { return advisor; }
    public String getStatus() { return status; }
    public double getAttendance() { return attendance; }
    public int getTotalCredits() { return totalCredits; }
    public double getCgpa() { return cgpa; }
    public List<Grade> getGrades() { return grades; }

    public void addGrade(Grade grade) {
        // Replace existing grade if course matches, otherwise add
        boolean found = false;
        for (int i = 0; i < grades.size(); i++) {
            if (grades.get(i).getCourseCode().equalsIgnoreCase(grade.getCourseCode())) {
                grades.set(i, grade);
                found = true;
                break;
            }
        }
        if (!found) {
            grades.add(grade);
        }
        recalculateCgpa();
    }

    public void recalculateCgpa() {
        if (grades.isEmpty()) {
            this.cgpa = 0.0;
            this.totalCredits = 0;
            return;
        }

        double totalGradePoints = 0;
        int creditsAccumulated = 0;

        for (Grade g : grades) {
            totalGradePoints += (g.getGradePoint() * g.getCredits());
            creditsAccumulated += g.getCredits();
        }

        this.totalCredits = creditsAccumulated;
        this.cgpa = creditsAccumulated > 0 ? Math.round((totalGradePoints / creditsAccumulated) * 100.0) / 100.0 : 0.0;
    }

    // Lightweight JSON serialization without external libraries
    public String toJson() {
        StringBuilder sb = new StringBuilder();
        sb.append("{");
        sb.append("\"id\":\"").append(escape(id)).append("\",");
        sb.append("\"name\":\"").append(escape(name)).append("\",");
        sb.append("\"department\":\"").append(escape(department)).append("\",");
        sb.append("\"deptCode\":\"").append(escape(deptCode)).append("\",");
        sb.append("\"email\":\"").append(escape(email)).append("\",");
        sb.append("\"phone\":\"").append(escape(phone)).append("\",");
        sb.append("\"semester\":\"").append(escape(semester)).append("\",");
        sb.append("\"enrollmentYear\":").append(enrollmentYear).append(",");
        sb.append("\"avatar\":\"").append(escape(avatar)).append("\",");
        sb.append("\"advisor\":\"").append(escape(advisor)).append("\",");
        sb.append("\"status\":\"").append(escape(status)).append("\",");
        sb.append("\"attendance\":").append(attendance).append(",");
        sb.append("\"totalCredits\":").append(totalCredits).append(",");
        sb.append("\"cgpa\":").append(cgpa).append(",");
        sb.append("\"grades\":[");
        for (int i = 0; i < grades.size(); i++) {
            sb.append(grades.get(i).toJson());
            if (i < grades.size() - 1) sb.append(",");
        }
        sb.append("]");
        sb.append("}");
        return sb.toString();
    }

    private String escape(String s) {
        if (s == null) return "";
        return s.replace("\"", "\\\"").replace("\n", "\\n").replace("\r", "");
    }
}
