package br.com.handyplan.service;

import br.com.handyplan.TesteIntegracao;
import br.com.handyplan.repository.UsuarioRepository;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class UsuarioAtualIntegracaoTest extends TesteIntegracao {

    @Autowired
    private UsuarioAtual atual;
    @Autowired
    private UsuarioRepository usuarios;

    @Test
    void recriaOUsuarioSeEleSumirDoBancoSemErroDeFk() throws Exception {
        Long antigo = atual.id();
        usuarios.deleteById(antigo); // simula banco recriado com o app rodando

        mvc.perform(post("/api/locais").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"apelido\":\"Casa\",\"endereco\":\"Rua A, 1\"}"))
                .andExpect(status().isCreated());

        Long novo = atual.id();
        assertThat(novo).isNotEqualTo(antigo);
        assertThat(usuarios.existsById(novo)).isTrue();
    }
}
