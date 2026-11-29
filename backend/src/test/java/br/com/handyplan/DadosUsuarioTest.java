package br.com.handyplan;

import br.com.handyplan.domain.Usuario;
import br.com.handyplan.repository.DadoUsuarioRepository;
import br.com.handyplan.service.AuthService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.context.WebApplicationContext;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.security.test.web.servlet.setup.SecurityMockMvcConfigurers.springSecurity;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class DadosUsuarioTest extends TesteIntegracao {

    private static final String CHAVE = "handyplan-tarefas";
    private static final String VALOR_JSON = "{\"state\":{\"itens\":[1,2]},\"version\":0}";
    private static final int LIMITE_DE_CHAVES = 40;
    private static final int LIMITE_DO_VALOR = 5_000_000;

    @Autowired
    private DadoUsuarioRepository dados;
    @Autowired
    private WebApplicationContext contexto;
    @Autowired
    private br.com.handyplan.service.DadoUsuarioService servico;

    @BeforeEach
    void limpar() {
        dados.deleteAll();
    }

    private static String corpo(String valor) {
        return "{\"valor\":\"" + valor.replace("\"", "\\\"") + "\"}";
    }

    private static String campo(String chave) {
        return "$['" + chave + "']";
    }

    private void gravar(MockMvc cliente, String chave, String valor) throws Exception {
        cliente.perform(put("/api/dados/" + chave).contentType(MediaType.APPLICATION_JSON).content(corpo(valor)))
                .andExpect(status().isNoContent());
    }

    @Test
    void getVazioDevolveObjetoVazio() throws Exception {
        mvc.perform(get("/api/dados"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$").isEmpty());
    }

    @Test
    void putEGetDevolveOValorBruto() throws Exception {
        gravar(mvc, CHAVE, VALOR_JSON);
        mvc.perform(get("/api/dados"))
                .andExpect(status().isOk())
                .andExpect(jsonPath(campo(CHAVE)).value(VALOR_JSON));
    }

    @Test
    void putDeNovoSobrescreveEAtualizaOMomento() throws Exception {
        gravar(mvc, CHAVE, "um");
        var primeiro = dados.findAll().get(0).getAtualizadoEm();
        gravar(mvc, CHAVE, "dois");
        mvc.perform(get("/api/dados")).andExpect(jsonPath(campo(CHAVE)).value("dois"));
        assertThat(dados.findAll()).hasSize(1);
        assertThat(dados.findAll().get(0).getAtualizadoEm()).isAfter(primeiro);
    }

    @Test
    void dadosSaoIsoladosEntreUsuariosEApagadosEmCascata() throws Exception {
        Usuario outro = new Usuario();
        outro.setNome("Outro");
        outro.setEmail("outro-dados@handyplan.local");
        outro = usuarios.saveAndFlush(outro);
        MockMvc cliente = MockMvcBuilders.webAppContextSetup(contexto).apply(springSecurity())
                .defaultRequest(get("/").with(user(AuthService.principal(outro))).with(csrf()))
                .build();
        try {
            gravar(mvc, CHAVE, "do-teste");
            gravar(cliente, CHAVE, "do-outro");

            mvc.perform(get("/api/dados")).andExpect(jsonPath(campo(CHAVE)).value("do-teste"));
            cliente.perform(get("/api/dados")).andExpect(jsonPath(campo(CHAVE)).value("do-outro"));

            cliente.perform(delete("/api/dados/" + CHAVE)).andExpect(status().isNoContent());
            mvc.perform(get("/api/dados")).andExpect(jsonPath(campo(CHAVE)).value("do-teste"));

            gravar(cliente, CHAVE, "de-novo");
            usuarios.delete(outro);
            usuarios.flush();
            assertThat(dados.findAll()).hasSize(1);
        } finally {
            if (usuarios.existsById(outro.getId())) usuarios.delete(outro);
        }
    }

    @Test
    void chaveInvalidaEh400() throws Exception {
        for (String chave : new String[]{"tarefas", "handyplan-", "handyplan-Maiuscula", "handyplan-com_underline", "handyplan-" + "a".repeat(51)}) {
            mvc.perform(put("/api/dados/" + chave).contentType(MediaType.APPLICATION_JSON).content(corpo("x")))
                    .andExpect(status().isBadRequest());
        }
        mvc.perform(delete("/api/dados/invalida")).andExpect(status().isBadRequest());
        assertThat(dados.findAll()).isEmpty();
    }

    @Test
    void valorAusenteOuAcimaDoLimiteEh400() throws Exception {
        mvc.perform(put("/api/dados/" + CHAVE).contentType(MediaType.APPLICATION_JSON).content("{}"))
                .andExpect(status().isBadRequest());
        mvc.perform(put("/api/dados/" + CHAVE).contentType(MediaType.APPLICATION_JSON).content(corpo("x".repeat(LIMITE_DO_VALOR + 1))))
                .andExpect(status().isBadRequest());
        assertThat(dados.findAll()).isEmpty();
    }

    @Test
    void aceitaValorNoLimite() throws Exception {
        gravar(mvc, CHAVE, "x".repeat(LIMITE_DO_VALOR));
        assertThat(dados.findAll().get(0).getValor()).hasSize(LIMITE_DO_VALOR);
    }

    @Test
    void temLimiteDeChavesPorUsuario() throws Exception {
        for (int i = 0; i < LIMITE_DE_CHAVES; i++) gravar(mvc, chaveNumero(i), "v");
        mvc.perform(put("/api/dados/" + chaveNumero(LIMITE_DE_CHAVES)).contentType(MediaType.APPLICATION_JSON).content(corpo("v")))
                .andExpect(status().isBadRequest());
        gravar(mvc, chaveNumero(0), "troca");
        assertThat(dados.findAll()).hasSize(LIMITE_DE_CHAVES);
    }

    private static String chaveNumero(int i) {
        return "handyplan-" + (char) ('a' + i / 26) + (char) ('a' + i % 26);
    }

    @Test
    void contaTemCotaTotalDeDezMilhoesDeCaracteres() throws Exception {
        gravar(mvc, "handyplan-a", "x".repeat(LIMITE_DO_VALOR));
        gravar(mvc, "handyplan-b", "x".repeat(LIMITE_DO_VALOR));
        mvc.perform(put("/api/dados/handyplan-c").contentType(MediaType.APPLICATION_JSON).content(corpo("x")))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.mensagem").value(org.hamcrest.Matchers.containsString("10.000.000")));
        gravar(mvc, "handyplan-a", "y".repeat(LIMITE_DO_VALOR));
        assertThat(dados.findAll()).hasSize(2);
        assertThat(dados.findAll().stream().mapToInt(d -> d.getValor().length()).sum()).isEqualTo(10_000_000);
    }

    @Test
    void visitanteTemCotaTotalDeTresMilhoesDeCaracteres() throws Exception {
        Usuario visitante = new Usuario();
        visitante.setNome("Visitante");
        visitante.setEmail("visitante-cota@handyplan.local");
        visitante.setVisitante(true);
        visitante = usuarios.saveAndFlush(visitante);
        MockMvc cliente = MockMvcBuilders.webAppContextSetup(contexto).apply(springSecurity())
                .defaultRequest(get("/").with(user(AuthService.principal(visitante))).with(csrf()))
                .build();
        try {
            gravar(cliente, "handyplan-a", "x".repeat(2_000_000));
            cliente.perform(put("/api/dados/handyplan-b").contentType(MediaType.APPLICATION_JSON).content(corpo("x".repeat(1_000_001))))
                    .andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.mensagem").value(org.hamcrest.Matchers.containsString("3.000.000")));
            gravar(cliente, "handyplan-b", "x".repeat(1_000_000));
            assertThat(dados.findAll()).hasSize(2);
        } finally {
            usuarios.delete(visitante);
        }
    }

    @Test
    void deleteApagaEEhIdempotente() throws Exception {
        gravar(mvc, CHAVE, "v");
        mvc.perform(delete("/api/dados/" + CHAVE)).andExpect(status().isNoContent());
        mvc.perform(delete("/api/dados/" + CHAVE)).andExpect(status().isNoContent());
        mvc.perform(get("/api/dados")).andExpect(jsonPath("$").isEmpty());
    }

    @Test
    void financasNaoSaoGravadasNoServidor() throws Exception {
        for (String chave : new String[]{"handyplan-financas", "handyplan-fixas"}) {
            mvc.perform(put("/api/dados/" + chave).contentType(MediaType.APPLICATION_JSON).content(corpo(VALOR_JSON)))
                    .andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.mensagem").value(org.hamcrest.Matchers.containsString("só no seu aparelho")));
        }
        assertThat(dados.findAll()).isEmpty();
    }

    @Test
    void copiaAntigaDeFinancasAindaPodeSerLidaEApagada() throws Exception {
        br.com.handyplan.domain.DadoUsuario antiga = new br.com.handyplan.domain.DadoUsuario();
        antiga.setUsuario(usuarioTeste);
        antiga.setChave("handyplan-financas");
        antiga.setValor(VALOR_JSON);
        dados.saveAndFlush(antiga);

        mvc.perform(get("/api/dados")).andExpect(jsonPath(campo("handyplan-financas")).value(VALOR_JSON));
        mvc.perform(delete("/api/dados/handyplan-financas")).andExpect(status().isNoContent());
        assertThat(dados.findAll()).isEmpty();
    }

    @Test
    void anonimoEh401() throws Exception {
        anonimo.perform(get("/api/dados")).andExpect(status().isUnauthorized());
        anonimo.perform(put("/api/dados/" + CHAVE).with(csrf()).contentType(MediaType.APPLICATION_JSON).content(corpo("x")))
                .andExpect(status().isUnauthorized());
        anonimo.perform(delete("/api/dados/" + CHAVE).with(csrf())).andExpect(status().isUnauthorized());
    }

    private int gravarEmParalelo(int threads, java.util.function.IntFunction<String> chaves, String valor) throws Exception {
        java.util.concurrent.ExecutorService pool = java.util.concurrent.Executors.newFixedThreadPool(threads);
        java.util.concurrent.CountDownLatch largada = new java.util.concurrent.CountDownLatch(1);
        java.util.List<java.util.concurrent.Future<Boolean>> resultados = new java.util.ArrayList<>();
        for (int i = 0; i < threads; i++) {
            final int k = i;
            resultados.add(pool.submit(() -> {
                largada.await();
                try {
                    servico.gravar(usuarioTeste.getId(), chaves.apply(k), valor);
                    return true;
                } catch (RuntimeException e) {
                    return false;
                }
            }));
        }
        largada.countDown();
        int aceitas = 0;
        for (java.util.concurrent.Future<Boolean> f : resultados) if (f.get()) aceitas++;
        pool.shutdown();
        return aceitas;
    }

    @Test
    void gravacoesParalelasEmChavesDiferentesRespeitamACota() throws Exception {
        int aceitas = gravarEmParalelo(8, k -> "handyplan-k" + "abcdefgh".charAt(k), "x".repeat(4_000_000));
        assertThat(dados.somaDosCaracteresExceto(usuarioTeste.getId(), "nenhuma")).isLessThanOrEqualTo(10_000_000L);
        assertThat(aceitas).isBetween(1, 2);
    }

    @Test
    void gravacoesParalelasRespeitamOLimiteDeQuarentaChaves() throws Exception {
        gravarEmParalelo(60, k -> "handyplan-c" + (char) ('a' + k / 26) + (char) ('a' + k % 26), "v");
        assertThat(dados.countByUsuarioId(usuarioTeste.getId())).isEqualTo(LIMITE_DE_CHAVES);
    }
}
