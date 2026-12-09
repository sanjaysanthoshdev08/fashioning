package com.fashioning.mail;

/** Sends plain-text emails. Uses SMTP when configured, otherwise writes the email to the log. */
public interface EmailSender {

    void send(String to, String subject, String body);
}
