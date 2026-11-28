package models;

public class Grade {
    private String courseCode;
    private String courseTitle;
    private int credits;
    private String semester;
    private double midterm;
    private double finalExam;
    private double assignment;
    private double totalScore;
    private String letterGrade;
    private double gradePoint;
    private String status;

    public Grade(String courseCode, String courseTitle, int credits, String semester,
                 double midterm, double finalExam, double assignment) {
        this.courseCode = courseCode;
        this.courseTitle = courseTitle;
        this.credits = credits;
        this.semester = semester;
        this.midterm = midterm;
        this.finalExam = finalExam;
        this.assignment = assignment;
        calculateScoreAndGrade();
    }

    public void calculateScoreAndGrade() {
        this.totalScore = this.midterm + this.finalExam + this.assignment;

        if (totalScore >= 90) {
            this.letterGrade = "A+";
            this.gradePoint = 4.0;
            this.status = "Passed";
        } else if (totalScore >= 85) {
            this.letterGrade = "A";
            this.gradePoint = 4.0;
            this.status = "Passed";
        } else if (totalScore >= 80) {
            this.letterGrade = "A-";
            this.gradePoint = 3.7;
            this.status = "Passed";
        } else if (totalScore >= 75) {
            this.letterGrade = "B+";
            this.gradePoint = 3.3;
            this.status = "Passed";
        } else if (totalScore >= 70) {
            this.letterGrade = "B";
            this.gradePoint = 3.0;
            this.status = "Passed";
        } else if (totalScore >= 65) {
            this.letterGrade = "B-";
            this.gradePoint = 2.7;
            this.status = "Passed";
        } else if (totalScore >= 60) {
            this.letterGrade = "C+";
            this.gradePoint = 2.3;
            this.status = "Passed";
        } else if (totalScore >= 50) {
            this.letterGrade = "C";
            this.gradePoint = 2.0;
            this.status = "Passed";
        } else if (totalScore >= 40) {
            this.letterGrade = "D";
            this.gradePoint = 1.0;
            this.status = "Conditional Pass";
        } else {
            this.letterGrade = "F";
            this.gradePoint = 0.0;
            this.status = "Failed";
        }
    }

    public String getCourseCode() { return courseCode; }
    public String getCourseTitle() { return courseTitle; }
    public int getCredits() { return credits; }
    public String getSemester() { return semester; }
    public double getMidterm() { return midterm; }
    public double getFinalExam() { return finalExam; }
    public double getAssignment() { return assignment; }
    public double getTotalScore() { return totalScore; }
    public String getLetterGrade() { return letterGrade; }
    public double getGradePoint() { return gradePoint; }
    public String getStatus() { return status; }

    public String toJson() {
        return "{" +
                "\"courseCode\":\"" + escape(courseCode) + "\"," +
                "\"courseTitle\":\"" + escape(courseTitle) + "\"," +
                "\"credits\":" + credits + "," +
                "\"semester\":\"" + escape(semester) + "\"," +
                "\"midterm\":" + midterm + "," +
                "\"finalExam\":" + finalExam + "," +
                "\"assignment\":" + assignment + "," +
                "\"totalScore\":" + totalScore + "," +
                "\"letterGrade\":\"" + letterGrade + "\"," +
                "\"gradePoint\":" + gradePoint + "," +
                "\"status\":\"" + status + "\"" +
                "}";
    }

    private String escape(String s) {
        if (s == null) return "";
        return s.replace("\"", "\\\"").replace("\n", "\\n").replace("\r", "");
    }
}
