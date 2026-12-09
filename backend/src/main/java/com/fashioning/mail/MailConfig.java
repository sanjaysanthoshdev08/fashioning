package com.fashioning.mail;

import java.util.Properties;

import com.fashioning.config.AppProperties;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.mail.javamail.JavaMailSenderImpl;

/** SMTP email when SPRING_MAIL_HOST is set (Brevo style: port 587 with STARTTLS), log-only otherwise. */
@Configuration
public class MailConfig {

    private static final Logger log = LoggerFactory.getLogger(MailConfig.class);

    @Bean
    EmailSender emailSender(AppProperties properties) {
        AppProperties.Mail mail = properties.mail();
        if (!mail.enabled()) {
            log.warn("SPRING_MAIL_HOST is not set: emails will be written to the log instead of being sent.");
            return new LoggingEmailSender();
        }
        JavaMailSenderImpl sender = new JavaMailSenderImpl();
        sender.setHost(mail.host());
        sender.setPort(mail.port());
        sender.setDefaultEncoding("UTF-8");
        boolean hasLogin = mail.username() != null && !mail.username().isBlank();
        if (hasLogin) {
            sender.setUsername(mail.username());
            sender.setPassword(mail.password());
        }
        Properties props = sender.getJavaMailProperties();
        props.put("mail.smtp.auth", Boolean.toString(hasLogin));
        props.put("mail.smtp.starttls.enable", "true");
        props.put("mail.smtp.connectiontimeout", "10000");
        props.put("mail.smtp.timeout", "10000");
        props.put("mail.smtp.writetimeout", "10000");
        return new SmtpEmailSender(sender, mail.from());
    }
}
