package com.tustanovskyy.varianty.service;

import com.tustanovskyy.varianty.domain.dto.auth.AuthResponse;
import com.tustanovskyy.varianty.domain.dto.auth.ForgotPasswordRequest;
import com.tustanovskyy.varianty.domain.dto.auth.ResetPasswordRequest;
import com.tustanovskyy.varianty.domain.entity.User;
import com.tustanovskyy.varianty.exception.ApiException;
import com.tustanovskyy.varianty.repository.UserRepository;
import com.tustanovskyy.varianty.security.JwtService;
import java.security.SecureRandom;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.Optional;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.mail.MailException;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

/**
 * "Forgot password": emails a 6-digit code that is valid for 15 minutes and allows 5 tries.
 * Asking for a code never reveals whether the email has an account.
 */
@Service
public class PasswordResetService {

	static final Duration CODE_LIFETIME = Duration.ofMinutes(15);
	/** A new code can't be requested for the same account more often than this. */
	static final Duration RESEND_INTERVAL = Duration.ofSeconds(60);
	static final int MAX_ATTEMPTS = 5;

	private static final Logger log = LoggerFactory.getLogger(PasswordResetService.class);

	private final UserRepository userRepository;
	private final PasswordEncoder passwordEncoder;
	private final JwtService jwtService;
	private final ObjectProvider<JavaMailSender> mailSender;
	private final String from;
	private final SecureRandom random = new SecureRandom();
	private Clock clock = Clock.systemUTC();

	public PasswordResetService(
			UserRepository userRepository,
			PasswordEncoder passwordEncoder,
			JwtService jwtService,
			ObjectProvider<JavaMailSender> mailSender,
			@Value("${varianty.mail.from:}") String from) {
		this.userRepository = userRepository;
		this.passwordEncoder = passwordEncoder;
		this.jwtService = jwtService;
		this.mailSender = mailSender;
		this.from = from;
	}

	void setClock(Clock clock) {
		this.clock = clock;
	}

	public void requestReset(ForgotPasswordRequest request) {
		Optional<User> found = userRepository.findByEmail(normalize(request.email()));
		if (found.isEmpty()) {
			return;
		}
		User user = found.get();
		Instant now = clock.instant();
		if (user.getResetCodeExpiresAt() != null
				&& user.getResetCodeExpiresAt().minus(CODE_LIFETIME).plus(RESEND_INTERVAL).isAfter(now)) {
			// A code was sent less than a minute ago; the user should use that one.
			return;
		}
		JavaMailSender sender = mailSender.getIfAvailable();
		if (sender == null || from == null || from.isBlank()) {
			log.error("Password reset requested but email sending isn't configured (MAIL_USERNAME / MAIL_PASSWORD)");
			throw new ApiException(HttpStatus.SERVICE_UNAVAILABLE, "Couldn't send the email");
		}
		String code = String.format("%06d", random.nextInt(1_000_000));

		boolean uk = "uk".equals(request.language());
		SimpleMailMessage message = new SimpleMailMessage();
		message.setFrom(from);
		message.setTo(user.getEmail());
		message.setSubject(uk ? "Краща брехня: код для зміни пароля" : "Best Lie: password reset code");
		message.setText(uk
				? "Ваш код для зміни пароля: " + code + "\n\nКод діє 15 хвилин. Якщо ви не просили змінити пароль, просто проігноруйте цей лист."
				: "Your password reset code: " + code + "\n\nThe code is valid for 15 minutes. If you didn't ask to reset your password, you can ignore this email.");
		try {
			sender.send(message);
		} catch (MailException e) {
			log.error("Couldn't send password reset email", e);
			throw new ApiException(HttpStatus.SERVICE_UNAVAILABLE, "Couldn't send the email");
		}
		// Saved only after the email went out, so a failed send doesn't start the one-minute resend pause.
		user.setResetCodeHash(passwordEncoder.encode(code));
		user.setResetCodeExpiresAt(now.plus(CODE_LIFETIME));
		user.setResetAttempts(0);
		userRepository.save(user);
	}

	/** Sets the new password and signs the user in. */
	public AuthResponse resetPassword(ResetPasswordRequest request) {
		User user = userRepository.findByEmail(normalize(request.email()))
				.orElseThrow(() -> new ApiException(HttpStatus.BAD_REQUEST, "Wrong or expired code"));
		Instant now = clock.instant();
		if (user.getResetCodeHash() == null
				|| user.getResetCodeExpiresAt() == null
				|| !user.getResetCodeExpiresAt().isAfter(now)
				|| user.getResetAttempts() >= MAX_ATTEMPTS) {
			throw new ApiException(HttpStatus.BAD_REQUEST, "Wrong or expired code");
		}
		if (!passwordEncoder.matches(request.code().trim(), user.getResetCodeHash())) {
			user.setResetAttempts(user.getResetAttempts() + 1);
			userRepository.save(user);
			throw new ApiException(HttpStatus.BAD_REQUEST, "Wrong or expired code");
		}
		user.setPasswordHash(passwordEncoder.encode(request.newPassword()));
		user.setResetCodeHash(null);
		user.setResetCodeExpiresAt(null);
		user.setResetAttempts(0);
		userRepository.save(user);
		String token = jwtService.issueToken(user.getId(), user.getDisplayName(), false);
		return new AuthResponse(token, user.getId(), user.getDisplayName(), false);
	}

	private static String normalize(String email) {
		return email.trim().toLowerCase();
	}
}
