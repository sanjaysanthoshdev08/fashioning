package com.fashioning.mail;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

/** Used when no SMTP server is configured (local development): the email is written to the log instead. */
public class LoggingEmailSender implements EmailSender {

    private static final Logger log = LoggerFactory.getLogger(LoggingEmailSender.class);

    @Override
    public void send(String to, String subject, String body) {
        log.info("SMTP not configured (SPRING_MAIL_HOST is empty); email NOT sent.\nTo: {}\nSubject: {}\n\n{}",
                to, subject, body);
    }
}
