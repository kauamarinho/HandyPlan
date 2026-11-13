package br.com.handyplan.security;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;

import java.util.Base64;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

class CifraDeSegredosTest {

    private static final String CHAVE = Base64.getEncoder().encodeToString(new byte[32]);

    @AfterEach
    void desligar() {
        CifraDeSegredos.configurar("");
    }

    @Test
    void cifraEDecifraSemGuardarOTextoClaro() {
        CifraDeSegredos.configurar(CHAVE);
        String cifrado = CifraDeSegredos.cifrar("1//refresh-token-secreto");
        assertTrue(CifraDeSegredos.cifrado(cifrado));
        assertFalse(cifrado.contains("refresh-token-secreto"));
        assertEquals("1//refresh-token-secreto", CifraDeSegredos.decifrar(cifrado));
        // IV novo a cada vez: o mesmo texto nunca gera o mesmo valor
        assertNotEquals(cifrado, CifraDeSegredos.cifrar("1//refresh-token-secreto"));
        // Já cifrado não cifra de novo
        assertEquals(cifrado, CifraDeSegredos.cifrar(cifrado));
    }

    @Test
    void valorAntigoEmTextoPuroAindaELido() {
        CifraDeSegredos.configurar(CHAVE);
        assertEquals("texto-antigo", CifraDeSegredos.decifrar("texto-antigo"));
        assertNull(CifraDeSegredos.decifrar(null));
    }

    @Test
    void semChaveNaoCifraMasNaoDecifraOQueJaEstaCifrado() {
        CifraDeSegredos.configurar(CHAVE);
        String cifrado = CifraDeSegredos.cifrar("segredo");
        CifraDeSegredos.configurar("");
        assertEquals("segredo-puro", CifraDeSegredos.cifrar("segredo-puro"));
        assertThrows(IllegalStateException.class, () -> CifraDeSegredos.decifrar(cifrado));
    }

    @Test
    void chaveComTamanhoErradoEhRecusadaNaSubida() {
        assertThrows(IllegalStateException.class, () -> CifraDeSegredos.configurar(Base64.getEncoder().encodeToString(new byte[16])));
    }
}
