package com.fashioning;

import java.util.List;
import java.util.concurrent.CopyOnWriteArrayList;
import java.util.concurrent.atomic.AtomicBoolean;

import com.fashioning.mail.EmailSender;

import org.springframework.mail.MailSendException;

/** Test double that keeps sent emails in memory so tests can read reset links. */
public class CapturingEmailSender implements EmailSender {

    public record SentEmail(String to, String subject, String body) {
    }

    private final List<SentEmail> sent = new CopyOnWriteArrayList<>();
    private final AtomicBoolean failNext = new AtomicBoolean(false);

    @Override
    public void send(String to, String subject, String body) {
        if (failNext.getAndSet(false)) {
            throw new MailSendException("Simulated SMTP failure");
        }
        sent.add(new SentEmail(to, subject, body));
    }

    public List<SentEmail> sentTo(String to) {
        return sent.stream().filter(e -> e.to().equalsIgnoreCase(to)).toList();
    }

    /** Makes the next send fail, like a wrong SMTP password. */
    public void failNextSend() {
        failNext.set(true);
    }
}
