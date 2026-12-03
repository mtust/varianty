package com.tustanovskyy.varianty.resources;

import com.tustanovskyy.varianty.domain.dto.auth.AuthResponse;
import com.tustanovskyy.varianty.domain.dto.auth.ForgotPasswordRequest;
import com.tustanovskyy.varianty.domain.dto.auth.ResetPasswordRequest;
import com.tustanovskyy.varianty.domain.dto.auth.GuestLoginRequest;
import com.tustanovskyy.varianty.domain.dto.auth.LoginRequest;
import com.tustanovskyy.varianty.domain.dto.auth.RegisterRequest;
import com.tustanovskyy.varianty.service.AuthService;
import com.tustanovskyy.varianty.service.PasswordResetService;
import com.tustanovskyy.varianty.security.PlayerPrincipal;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/auth")
public class AuthResources {

	private final AuthService authService;
	private final PasswordResetService passwordResetService;

	public AuthResources(AuthService authService, PasswordResetService passwordResetService) {
		this.authService = authService;
		this.passwordResetService = passwordResetService;
	}

	@PostMapping("/register")
	public AuthResponse register(@Valid @RequestBody RegisterRequest request) {
		return authService.register(request);
	}

	@PostMapping("/login")
	public AuthResponse login(@Valid @RequestBody LoginRequest request) {
		return authService.login(request);
	}

	@PostMapping("/guest")
	public AuthResponse guest(@Valid @RequestBody GuestLoginRequest request) {
		return authService.guest(request);
	}

	/** Emails a reset code. Always 204, so the response doesn't reveal whether the email is registered. */
	@PostMapping("/forgot-password")
	public ResponseEntity<Void> forgotPassword(@Valid @RequestBody ForgotPasswordRequest request) {
		passwordResetService.requestReset(request);
		return ResponseEntity.noContent().build();
	}

	@PostMapping("/reset-password")
	public AuthResponse resetPassword(@Valid @RequestBody ResetPasswordRequest request) {
		return passwordResetService.resetPassword(request);
	}

	@PostMapping("/refresh")
	public AuthResponse refresh(@AuthenticationPrincipal PlayerPrincipal principal) {
		return authService.refresh(principal);
	}

	@DeleteMapping("/me")
	public ResponseEntity<Void> deleteMe(@AuthenticationPrincipal PlayerPrincipal principal) {
		authService.deleteAccount(principal);
		return ResponseEntity.noContent().build();
	}
}
