import com.sun.net.httpserver.HttpExchange;
import com.sun.net.httpserver.HttpHandler;
import com.sun.net.httpserver.HttpServer;
import controllers.StudentController;

import java.io.File;
import java.io.FileInputStream;
import java.io.IOException;
import java.io.OutputStream;
import java.net.InetSocketAddress;
import java.nio.file.Files;
import java.util.concurrent.Executors;

public class Main {
    private static final int PORT = 8080;

    public static void main(String[] args) {
        try {
            HttpServer server = HttpServer.create(new InetSocketAddress(PORT), 0);

            // API Controller Handler
            StudentController studentController = new StudentController();
            server.createContext("/api", studentController);

            // Static Web Server Handler (serves index.html, css, js)
            server.createContext("/", new StaticFileHandler());

            server.setExecutor(Executors.newFixedThreadPool(10));
            server.start();

            printBanner();
        } catch (IOException e) {
            System.err.println("Failed to start Java Student Information Server: " + e.getMessage());
            e.printStackTrace();
        }
    }

    private static void printBanner() {
        System.out.println("==================================================================");
        System.out.println("   STUDENT INFORMATION SYSTEM - JAVA BACKEND SERVER ACTIVE       ");
        System.out.println("==================================================================");
        System.out.println(" Server running at: http://localhost:" + PORT);
        System.out.println(" Frontend URL:     http://localhost:" + PORT + "/index.html");
        System.out.println(" API Status:       http://localhost:" + PORT + "/api/status");
        System.out.println(" Student Records:  http://localhost:" + PORT + "/api/students");
        System.out.println("==================================================================");
        System.out.println(" Press Ctrl+C to stop server.\n");
    }

    // Static File Server to serve the website directly from Java
    static class StaticFileHandler implements HttpHandler {
        @Override
        public void handle(HttpExchange exchange) throws IOException {
            String path = exchange.getRequestURI().getPath();
            if (path == null || path.equals("/")) {
                path = "/index.html";
            }

            // Look in parent directory (workspace root)
            File file = new File(".." + path);
            if (!file.exists()) {
                file = new File("." + path);
            }

            if (!file.exists() || file.isDirectory()) {
                String response = "404 Not Found";
                exchange.sendResponseHeaders(404, response.length());
                try (OutputStream os = exchange.getResponseBody()) {
                    os.write(response.getBytes());
                }
                return;
            }

            String mimeType = Files.probeContentType(file.toPath());
            if (mimeType == null) {
                if (path.endsWith(".css")) mimeType = "text/css";
                else if (path.endsWith(".js")) mimeType = "application/javascript";
                else if (path.endsWith(".html")) mimeType = "text/html";
                else mimeType = "application/octet-stream";
            }

            exchange.getResponseHeaders().set("Content-Type", mimeType);
            exchange.sendResponseHeaders(200, file.length());

            try (FileInputStream fis = new FileInputStream(file);
                 OutputStream os = exchange.getResponseBody()) {
                byte[] buffer = new byte[4096];
                int count;
                while ((count = fis.read(buffer)) >= 0) {
                    os.write(buffer, 0, count);
                }
            }
        }
    }
}
