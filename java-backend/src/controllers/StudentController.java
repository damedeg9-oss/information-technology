package controllers;

import com.sun.net.httpserver.HttpExchange;
import com.sun.net.httpserver.HttpHandler;
import data.StudentDataStore;
import models.Grade;
import models.Student;

import java.io.BufferedReader;
import java.io.IOException;
import java.io.InputStreamReader;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

public class StudentController implements HttpHandler {

    @Override
    public void handle(HttpExchange exchange) throws IOException {
        // Set CORS headers for all incoming requests
        setCorsHeaders(exchange);

        String method = exchange.getRequestMethod();
        String path = exchange.getRequestURI().getPath();

        // Handle CORS OPTIONS pre-flight
        if ("OPTIONS".equalsIgnoreCase(method)) {
            exchange.sendResponseHeaders(204, -1);
            return;
        }

        try {
            if ("/api/status".equals(path) && "GET".equalsIgnoreCase(method)) {
                handleStatus(exchange);
            } else if ("/api/students".equals(path) && "GET".equalsIgnoreCase(method)) {
                handleGetStudents(exchange);
            } else if ("/api/students/get".equals(path) && "GET".equalsIgnoreCase(method)) {
                handleGetStudentById(exchange);
            } else if ("/api/login".equals(path) && "POST".equalsIgnoreCase(method)) {
                handleLogin(exchange);
            } else if ("/api/grades/add".equals(path) && "POST".equalsIgnoreCase(method)) {
                handleAddGrade(exchange);
            } else if ("/api/students/add".equals(path) && "POST".equalsIgnoreCase(method)) {
                handleAddStudent(exchange);
            } else {
                sendJsonResponse(exchange, 404, "{\"error\":\"Endpoint not found\"}");
            }
        } catch (Exception e) {
            e.printStackTrace();
            sendJsonResponse(exchange, 500, "{\"error\":\"" + e.getMessage() + "\"}");
        }
    }

    private void handleStatus(HttpExchange exchange) throws IOException {
        String json = "{\"status\":\"online\",\"service\":\"Student Information System API\",\"version\":\"2.0\",\"port\":8080}";
        sendJsonResponse(exchange, 200, json);
    }

    private void handleGetStudents(HttpExchange exchange) throws IOException {
        Map<String, String> query = parseQuery(exchange.getRequestURI().getQuery());
        String dept = query.get("dept");
        List<Student> list = StudentDataStore.getStudentsByDept(dept);

        StringBuilder sb = new StringBuilder();
        sb.append("[");
        for (int i = 0; i < list.size(); i++) {
            sb.append(list.get(i).toJson());
            if (i < list.size() - 1) sb.append(",");
        }
        sb.append("]");

        sendJsonResponse(exchange, 200, sb.toString());
    }

    private void handleGetStudentById(HttpExchange exchange) throws IOException {
        Map<String, String> query = parseQuery(exchange.getRequestURI().getQuery());
        String id = query.get("id");
        if (id == null) {
            sendJsonResponse(exchange, 400, "{\"error\":\"Missing student id\"}");
            return;
        }

        Student student = StudentDataStore.getStudentById(id);
        if (student == null) {
            sendJsonResponse(exchange, 404, "{\"error\":\"Student not found\"}");
            return;
        }

        sendJsonResponse(exchange, 200, student.toJson());
    }

    private void handleLogin(HttpExchange exchange) throws IOException {
        String body = readRequestBody(exchange);
        Map<String, String> params = parseJsonSimple(body);
        String studentId = params.get("studentId");
        String username  = params.get("username");

        if (studentId == null || username == null) {
            sendJsonResponse(exchange, 400, "{\"error\":\"Missing studentId or username\"}");
            return;
        }

        Student student = StudentDataStore.getStudentById(studentId);
        // Authenticate: student ID must exist AND the provided username must match the student's name (case-insensitive)
        if (student != null && student.getName().trim().equalsIgnoreCase(username.trim())) {
            sendJsonResponse(exchange, 200, "{\"success\":true,\"student\":" + student.toJson() + "}");
        } else {
            sendJsonResponse(exchange, 401, "{\"error\":\"Invalid student ID or username\"}");
        }
    }

    private void handleAddGrade(HttpExchange exchange) throws IOException {
        String body = readRequestBody(exchange);
        Map<String, String> params = parseJsonSimple(body);

        String studentId = params.get("studentId");
        String courseCode = params.get("courseCode");
        String courseTitle = params.get("courseTitle");
        int credits = Integer.parseInt(params.getOrDefault("credits", "3"));
        String semester = params.getOrDefault("semester", "Semester 6");
        double midterm = Double.parseDouble(params.getOrDefault("midterm", "0"));
        double finalExam = Double.parseDouble(params.getOrDefault("finalExam", "0"));
        double assignment = Double.parseDouble(params.getOrDefault("assignment", "0"));

        Student student = StudentDataStore.getStudentById(studentId);
        if (student == null) {
            sendJsonResponse(exchange, 404, "{\"error\":\"Student not found\"}");
            return;
        }

        Grade newGrade = new Grade(courseCode, courseTitle, credits, semester, midterm, finalExam, assignment);
        student.addGrade(newGrade);
        StudentDataStore.saveStudent(student);

        sendJsonResponse(exchange, 200, "{\"success\":true,\"student\":" + student.toJson() + "}");
    }

    private void handleAddStudent(HttpExchange exchange) throws IOException {
        String body = readRequestBody(exchange);
        Map<String, String> params = parseJsonSimple(body);

        String id = params.get("id");
        String name = params.get("name");
        String department = params.get("department");
        String deptCode = params.get("deptCode");
        String email = params.get("email");
        String semester = params.getOrDefault("semester", "1st Semester");

        if (id == null || name == null) {
            sendJsonResponse(exchange, 400, "{\"error\":\"Missing required student fields\"}");
            return;
        }

        Student newStudent = new Student(
                id,
                "password123",
                name,
                department,
                deptCode,
                email,
                "+1 (555) 000-0000",
                semester,
                2024,
                "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=400",
                "Department Chair",
                "Active",
                100.0,
                0,
                4.0
        );

        StudentDataStore.saveStudent(newStudent);
        sendJsonResponse(exchange, 201, "{\"success\":true,\"student\":" + newStudent.toJson() + "}");
    }

    private void setCorsHeaders(HttpExchange exchange) {
        exchange.getResponseHeaders().set("Access-Control-Allow-Origin", "*");
        exchange.getResponseHeaders().set("Access-Control-Allow-Methods", "GET, POST, OPTIONS, PUT, DELETE");
        exchange.getResponseHeaders().set("Access-Control-Allow-Headers", "Content-Type, Authorization");
    }

    private void sendJsonResponse(HttpExchange exchange, int statusCode, String responseText) throws IOException {
        byte[] bytes = responseText.getBytes(StandardCharsets.UTF_8);
        exchange.getResponseHeaders().set("Content-Type", "application/json; charset=UTF-8");
        exchange.sendResponseHeaders(statusCode, bytes.length);
        try (OutputStream os = exchange.getResponseBody()) {
            os.write(bytes);
        }
    }

    private String readRequestBody(HttpExchange exchange) throws IOException {
        try (BufferedReader br = new BufferedReader(new InputStreamReader(exchange.getRequestBody(), StandardCharsets.UTF_8))) {
            StringBuilder sb = new StringBuilder();
            String line;
            while ((line = br.readLine()) != null) {
                sb.append(line);
            }
            return sb.toString();
        }
    }

    private Map<String, String> parseQuery(String query) {
        Map<String, String> result = new HashMap<>();
        if (query == null) return result;
        for (String param : query.split("&")) {
            String[] pair = param.split("=");
            if (pair.length > 1) {
                result.put(pair[0], pair[1]);
            } else if (pair.length == 1) {
                result.put(pair[0], "");
            }
        }
        return result;
    }

    // Lightweight parser for JSON key-value pairs without 3rd party jar dependencies
    private Map<String, String> parseJsonSimple(String json) {
        Map<String, String> map = new HashMap<>();
        if (json == null || json.trim().isEmpty()) return map;

        String cleaned = json.trim();
        if (cleaned.startsWith("{")) cleaned = cleaned.substring(1);
        if (cleaned.endsWith("}")) cleaned = cleaned.substring(0, cleaned.length() - 1);

        String[] tokens = cleaned.split(",(?=(?:[^\"]*\"[^\"]*\")*[^\"]*$)");
        for (String token : tokens) {
            String[] parts = token.split(":", 2);
            if (parts.length == 2) {
                String key = parts[0].trim().replace("\"", "");
                String val = parts[1].trim().replace("\"", "");
                map.put(key, val);
            }
        }
        return map;
    }
}
