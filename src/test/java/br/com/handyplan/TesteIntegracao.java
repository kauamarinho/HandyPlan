package br.com.handyplan;

import br.com.handyplan.repository.LocalRepository;
import br.com.handyplan.repository.TarefaRepository;
import org.junit.jupiter.api.BeforeEach;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

/** Base dos testes: sobe a aplicação com H2 e limpa tarefas e locais antes de cada teste. */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
public abstract class TesteIntegracao {

    @Autowired
    protected MockMvc mvc;
    @Autowired
    private TarefaRepository tarefas;
    @Autowired
    private LocalRepository locais;

    @BeforeEach
    void limparDados() {
        tarefas.deleteAll();
        locais.deleteAll();
    }
}
