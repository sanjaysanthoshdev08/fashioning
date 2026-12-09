package com.fashioning;

import java.util.TimeZone;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.context.properties.ConfigurationPropertiesScan;
import org.springframework.scheduling.annotation.EnableScheduling;

@SpringBootApplication
@ConfigurationPropertiesScan
@EnableScheduling
public class FashioningApplication {

    public static void main(String[] args) {
        // Run in UTC: consistent timestamps, and PostgreSQL rejects some legacy JVM zone names (e.g. Asia/Calcutta).
        TimeZone.setDefault(TimeZone.getTimeZone("UTC"));
        SpringApplication.run(FashioningApplication.class, args);
    }
}
