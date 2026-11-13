package br.com.handyplan.integration.telegram;

import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;

class TelegramClientTest {

    @Test
    void mensagemDeErroNaoLevaOTokenDoBot() {
        String erro = "I/O error on GET request for \"https://api.telegram.org/bot123456:ABC-def_GHI/getUpdates\": Read timed out";
        assertEquals("I/O error on GET request for \"https://api.telegram.org/bot***/getUpdates\": Read timed out",
                TelegramClient.semToken(erro));
        assertEquals("502 Bad Gateway", TelegramClient.semToken("502 Bad Gateway"));
        assertNull(TelegramClient.semToken(null));
    }
}
