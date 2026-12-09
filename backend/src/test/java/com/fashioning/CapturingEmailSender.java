package com.fashioning;

import java.util.List;
import java.util.concurrent.CopyOnWriteArrayList;

import com.fashioning.mail.EmailSender;

/** Test double that keeps sent emails in memory so tests can read reset links. */
public class CapturingEmailSender implements EmailSender {

    public record SentEmail(String to, String subject, String body) {
    }

    private final List<SentEmail> sent = new CopyOnWriteArrayList<>();

    @Override
    public void send(String to, String subject, String body) {
        sent.add(new SentEmail(to, subject, body));
    }

    public List<SentEmail> sentTo(String to) {
        return sent.stream().filter(e -> e.to().equalsIgnoreCase(to)).toList();
    }
}
