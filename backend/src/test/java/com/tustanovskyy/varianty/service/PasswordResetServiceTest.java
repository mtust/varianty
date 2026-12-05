package com.tustanovskyy.varianty.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.tustanovskyy.varianty.domain.dto.auth.AuthResponse;
import com.tustanovskyy.varianty.domain.dto.auth.ForgotPasswordRequest;
import com.tustanovskyy.varianty.domain.dto.auth.ResetPasswordRequest;
import com.tustanovskyy.varianty.domain.entity.User;
import com.tustanovskyy.varianty.exception.ApiException;
import com.tustanovskyy.varianty.repository.UserRepository;
import com.tustanovskyy.varianty.security.JwtService;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.Optional;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.http.HttpStatus;
import org.springframework.mail.MailSendException;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;

class PasswordResetServiceTest {

	private static final Instant NOW = Instant.parse("2026-12-03T10:00:00Z");

	private UserRepository users;
	private JavaMailSender mailSender;
	private BCryptPasswordEncoder encoder;
	private PasswordResetService service;
	private User user;

	@BeforeEach
	@SuppressWarnings("unchecked")
	void setUp() {
		users = mock(UserRepository.class);
		mailSender = mock(JavaMailSender.class);
		ObjectProvider<JavaMailSender> provider = mock(ObjectProvider.class);
		when(provider.getIfAvailable()).thenReturn(mailSender);
		encoder = new BCryptPasswordEncoder(4);
		JwtService jwt = new JwtService("test-secret-that-is-at-least-32-bytes-long!!", 43200, 1440);
		service = new PasswordResetService(users, encoder, jwt, provider, "noreply@example.com");
		service.setClock(Clock.fixed(NOW, ZoneOffset.UTC));
		user = User.builder().id("u1").email("a@b.com").displayName("Ann").passwordHash(encoder.encode("oldpassword")).build();
		when(users.findByEmail("a@b.com")).thenReturn(Optional.of(user));
	}

	private String requestCode() {
		service.requestReset(new ForgotPasswordRequest(" A@B.com ", "en"));
		ArgumentCaptor<SimpleMailMessage> sent = ArgumentCaptor.forClass(SimpleMailMessage.class);
		verify(mailSender).send(sent.capture());
		Matcher m = Pattern.compile("(\\d{6})").matcher(sent.getValue().getText());
		assertThat(m.find()).isTrue();
		return m.group(1);
	}

	@Test
	void unknownEmailIsSilent() {
		when(users.findByEmail("x@y.com")).thenReturn(Optional.empty());
		service.requestReset(new ForgotPasswordRequest("x@y.com", "en"));
		verify(mailSender, never()).send(any(SimpleMailMessage.class));
	}

	@Test
	void correctCodeSetsNewPasswordAndSignsIn() {
		String code = requestCode();
		assertThat(user.getResetCodeHash()).isNotEqualTo(code);

		AuthResponse response = service.resetPassword(new ResetPasswordRequest("a@b.com", code, "newpassword"));

		assertThat(response.playerId()).isEqualTo("u1");
		assertThat(encoder.matches("newpassword", user.getPasswordHash())).isTrue();
		assertThat(user.getResetCodeHash()).isNull();
	}

	@Test
	void codeCannotBeReused() {
		String code = requestCode();
		service.resetPassword(new ResetPasswordRequest("a@b.com", code, "newpassword"));
		assertThatThrownBy(() -> service.resetPassword(new ResetPasswordRequest("a@b.com", code, "another1")))
				.isInstanceOfSatisfying(ApiException.class, e -> assertThat(e.getStatus()).isEqualTo(HttpStatus.BAD_REQUEST));
	}

	@Test
	void expiredCodeIsRejected() {
		String code = requestCode();
		service.setClock(Clock.fixed(NOW.plus(Duration.ofMinutes(16)), ZoneOffset.UTC));
		assertThatThrownBy(() -> service.resetPassword(new ResetPasswordRequest("a@b.com", code, "newpassword")))
				.isInstanceOf(ApiException.class);
	}

	@Test
	void tooManyWrongCodesLockTheCode() {
		String code = requestCode();
		String wrong = code.equals("000000") ? "111111" : "000000";
		for (int i = 0; i < PasswordResetService.MAX_ATTEMPTS; i++) {
			assertThatThrownBy(() -> service.resetPassword(new ResetPasswordRequest("a@b.com", wrong, "newpassword")))
					.isInstanceOf(ApiException.class);
		}
		assertThatThrownBy(() -> service.resetPassword(new ResetPasswordRequest("a@b.com", code, "newpassword")))
				.isInstanceOf(ApiException.class);
		assertThat(encoder.matches("oldpassword", user.getPasswordHash())).isTrue();
	}

	@Test
	void secondRequestWithinAMinuteSendsNothing() {
		requestCode();
		service.requestReset(new ForgotPasswordRequest("a@b.com", "en"));
		verify(mailSender, times(1)).send(any(SimpleMailMessage.class));
	}

	@Test
	void failedSendDoesNotBlockTheNextRequest() {
		doThrow(new MailSendException("smtp down"))
				.doNothing()
				.when(mailSender).send(any(SimpleMailMessage.class));
		assertThatThrownBy(() -> service.requestReset(new ForgotPasswordRequest("a@b.com", "en")))
				.isInstanceOfSatisfying(ApiException.class, e -> assertThat(e.getStatus()).isEqualTo(HttpStatus.SERVICE_UNAVAILABLE));
		assertThat(user.getResetCodeHash()).isNull();

		service.requestReset(new ForgotPasswordRequest("a@b.com", "en"));
		verify(mailSender, times(2)).send(any(SimpleMailMessage.class));
		assertThat(user.getResetCodeHash()).isNotNull();
	}
}
