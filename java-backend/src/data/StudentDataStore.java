package data;

import models.Grade;
import models.Student;

import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.concurrent.ConcurrentHashMap;

public class StudentDataStore {
    private static final ConcurrentHashMap<String, Student> students = new ConcurrentHashMap<>();

    static {
        preloadData();
    }

    private static void preloadData() {
        // 1. Alex Rivera - Computer Science & Engineering
        Student alex = new Student(
                "STU-2024-CS01",
                "password123",
                "Alex Rivera",
                "Computer Science & Engineering",
                "CSE",
                "alex.rivera@university.edu",
                "+1 (555) 234-8901",
                "6th Semester (Year 3)",
                2022,
                "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=400",
                "Dr. Alan Turing, Ph.D.",
                "Active / Dean's Honors",
                96.4,
                0,
                0.0
        );
        alex.addGrade(new Grade("CS-301", "Advanced Data Structures & Algorithms", 4, "Semester 6", 29, 66, 10));
        alex.addGrade(new Grade("CS-302", "Database Management Systems & SQL", 3, "Semester 6", 27, 63, 9));
        alex.addGrade(new Grade("CS-303", "Operating Systems & System Architecture", 4, "Semester 6", 28, 65, 10));
        alex.addGrade(new Grade("CS-304", "Web Technologies & Full-Stack Development", 3, "Semester 6", 30, 68, 10));
        alex.addGrade(new Grade("CS-305", "Software Engineering & Agile Methodologies", 3, "Semester 6", 26, 61, 9));
        alex.addGrade(new Grade("CS-306", "Artificial Intelligence & Machine Learning", 3, "Semester 6", 28, 64, 10));
        students.put(alex.getId().toLowerCase(), alex);

        // 2. Sophia Chen - Electrical & Electronics Engineering
        Student sophia = new Student(
                "STU-2024-EE02",
                "password123",
                "Sophia Chen",
                "Electrical & Electronics Engineering",
                "EEE",
                "sophia.chen@university.edu",
                "+1 (555) 456-7890",
                "6th Semester (Year 3)",
                2022,
                "https://images.unsplash.com/photo-1517841905240-472988babdf9?w=400",
                "Prof. Nikola Tesla, M.Sc.",
                "Active",
                94.2,
                0,
                0.0
        );
        sophia.addGrade(new Grade("EE-310", "Digital Signal Processing & Wavelets", 4, "Semester 6", 28, 64, 9));
        sophia.addGrade(new Grade("EE-312", "Microcontrollers & Embedded IoT Systems", 4, "Semester 6", 26, 60, 9));
        sophia.addGrade(new Grade("EE-314", "Electromagnetic Fields & Antennas", 3, "Semester 6", 25, 58, 8));
        sophia.addGrade(new Grade("EE-316", "Control Systems & Robotics Automation", 3, "Semester 6", 27, 63, 10));
        students.put(sophia.getId().toLowerCase(), sophia);

        // 3. Marcus Vance - Business Administration & Management
        Student marcus = new Student(
                "STU-2024-BA05",
                "password123",
                "Marcus Vance",
                "Business Administration & Management",
                "BBA",
                "marcus.vance@university.edu",
                "+1 (555) 789-0123",
                "4th Semester (Year 2)",
                2023,
                "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=400",
                "Dr. Peter Drucker, Ph.D.",
                "Active",
                91.5,
                0,
                0.0
        );
        marcus.addGrade(new Grade("BA-201", "Managerial Economics & Market Analysis", 3, "Semester 4", 27, 61, 9));
        marcus.addGrade(new Grade("BA-202", "Financial Accounting & Reporting", 4, "Semester 4", 26, 59, 9));
        marcus.addGrade(new Grade("BA-203", "Organizational Leadership & Strategy", 3, "Semester 4", 29, 65, 10));
        marcus.addGrade(new Grade("BA-204", "Marketing Analytics & Consumer Behavior", 3, "Semester 4", 25, 57, 8));
        students.put(marcus.getId().toLowerCase(), marcus);

        // 4. Elena Rostova - Artificial Intelligence & Data Science
        Student elena = new Student(
                "STU-2024-AI08",
                "password123",
                "Elena Rostova",
                "Artificial Intelligence & Data Science",
                "AIDS",
                "elena.rostova@university.edu",
                "+1 (555) 998-1234",
                "6th Semester (Year 3)",
                2022,
                "https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=400",
                "Dr. Geoffrey Hinton, Ph.D.",
                "Active / Valedictorian Track",
                98.2,
                0,
                0.0
        );
        elena.addGrade(new Grade("AI-301", "Deep Learning & Neural Architectures", 4, "Semester 6", 30, 69, 10));
        elena.addGrade(new Grade("AI-302", "Natural Language Processing & LLMs", 4, "Semester 6", 29, 67, 10));
        elena.addGrade(new Grade("AI-303", "Computer Vision & Multi-Modal Perception", 3, "Semester 6", 28, 65, 10));
        elena.addGrade(new Grade("AI-304", "Big Data Processing & MLOps Pipelines", 3, "Semester 6", 29, 64, 9));
        students.put(elena.getId().toLowerCase(), elena);
    }

    public static List<Student> getAllStudents() {
        return new ArrayList<>(students.values());
    }

    public static Student getStudentById(String id) {
        if (id == null) return null;
        return students.get(id.trim().toLowerCase());
    }

    public static void saveStudent(Student student) {
        students.put(student.getId().toLowerCase(), student);
    }

    public static List<Student> getStudentsByDept(String deptCode) {
        if (deptCode == null || deptCode.equalsIgnoreCase("ALL")) {
            return getAllStudents();
        }
        List<Student> filtered = new ArrayList<>();
        for (Student s : students.values()) {
            if (s.getDeptCode().equalsIgnoreCase(deptCode)) {
                filtered.add(s);
            }
        }
        return filtered;
    }
}
