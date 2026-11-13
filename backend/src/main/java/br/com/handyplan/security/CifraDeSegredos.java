package br.com.handyplan.security;

import javax.crypto.Cipher;
import javax.crypto.spec.GCMParameterSpec;
import javax.crypto.spec.SecretKeySpec;
import java.nio.ByteBuffer;
import java.nio.charset.StandardCharsets;
import java.security.GeneralSecurityException;
import java.security.SecureRandom;
import java.util.Base64;

/**
 * Cifra (AES-256-GCM) dos segredos que ficam no banco, como o refresh token do Google. Quem lê o banco (backup,
 * dump, acesso indevido) não leva o token junto: a chave vem do ambiente (HANDYPLAN_CHAVE_CIFRA), nunca do banco.
 * O valor cifrado começa com "enc:v1:"; sem esse prefixo o texto é lido como está, o que permite migrar valores antigos.
 * Sem chave configurada nada é cifrado (desenvolvimento).
 */
public final class CifraDeSegredos {

    static final String PREFIXO = "enc:v1:";
    private static final int TAMANHO_CHAVE = 32;
    private static final int TAMANHO_IV = 12;
    private static final SecureRandom ALEATORIO = new SecureRandom();

    private static volatile SecretKeySpec chave;

    private CifraDeSegredos() {
    }

    /** @param chaveBase64 32 bytes em base64; vazio desliga a cifra. @throws IllegalStateException se a chave não tem 32 bytes */
    public static void configurar(String chaveBase64) {
        if (chaveBase64 == null || chaveBase64.isBlank()) {
            chave = null;
            return;
        }
        byte[] bytes = Base64.getDecoder().decode(chaveBase64.trim());
        if (bytes.length != TAMANHO_CHAVE) {
            throw new IllegalStateException("HANDYPLAN_CHAVE_CIFRA deve ter 32 bytes em base64 (openssl rand -base64 32)");
        }
        chave = new SecretKeySpec(bytes, "AES");
    }

    public static boolean ativa() {
        return chave != null;
    }

    public static boolean cifrado(String valor) {
        return valor != null && valor.startsWith(PREFIXO);
    }

    public static String cifrar(String claro) {
        SecretKeySpec k = chave;
        if (claro == null || k == null || cifrado(claro)) return claro;
        try {
            byte[] iv = new byte[TAMANHO_IV];
            ALEATORIO.nextBytes(iv);
            Cipher c = Cipher.getInstance("AES/GCM/NoPadding");
            c.init(Cipher.ENCRYPT_MODE, k, new GCMParameterSpec(128, iv));
            byte[] cifrado = c.doFinal(claro.getBytes(StandardCharsets.UTF_8));
            return PREFIXO + Base64.getEncoder().encodeToString(ByteBuffer.allocate(iv.length + cifrado.length).put(iv).put(cifrado).array());
        } catch (GeneralSecurityException e) {
            throw new IllegalStateException("Não foi possível cifrar o segredo", e);
        }
    }

    public static String decifrar(String valor) {
        if (!cifrado(valor)) return valor;
        SecretKeySpec k = chave;
        if (k == null) throw new IllegalStateException("O banco tem segredos cifrados, mas HANDYPLAN_CHAVE_CIFRA não está configurada");
        try {
            byte[] tudo = Base64.getDecoder().decode(valor.substring(PREFIXO.length()));
            Cipher c = Cipher.getInstance("AES/GCM/NoPadding");
            c.init(Cipher.DECRYPT_MODE, k, new GCMParameterSpec(128, tudo, 0, TAMANHO_IV));
            return new String(c.doFinal(tudo, TAMANHO_IV, tudo.length - TAMANHO_IV), StandardCharsets.UTF_8);
        } catch (GeneralSecurityException e) {
            throw new IllegalStateException("Não foi possível decifrar o segredo: a chave HANDYPLAN_CHAVE_CIFRA mudou?", e);
        }
    }
}
