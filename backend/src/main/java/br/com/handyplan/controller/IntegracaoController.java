package br.com.handyplan.controller;

import br.com.handyplan.dto.IntegracaoRequest;
import br.com.handyplan.dto.IntegracaoResponse;
import br.com.handyplan.security.UsuarioAtual;
import br.com.handyplan.service.integracoes.IntegracaoService;
import jakarta.servlet.http.HttpSession;
import jakarta.validation.Valid;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.servlet.view.RedirectView;

import java.util.List;
import java.util.Map;

/** Plugins de comunicação: Google Agenda, Telegram e e-mail. */
@RestController
@RequestMapping("/api/integracoes")
public class IntegracaoController {

    private static final Logger log = LoggerFactory.getLogger(IntegracaoController.class);
    private static final String ESTADO_GOOGLE = "handyplan.google.estado";

    private final IntegracaoService service;
    private final UsuarioAtual atual;
    private final String appUrl;

    public IntegracaoController(IntegracaoService service, UsuarioAtual atual, @Value("${handyplan.integracoes.app-url}") String appUrl) {
        this.service = service;
        this.atual = atual;
        this.appUrl = appUrl;
    }

    @GetMapping
    public List<IntegracaoResponse> listar() {
        return service.listar(atual.id());
    }

    @PutMapping("/{tipo}")
    public IntegracaoResponse definir(@PathVariable String tipo, @Valid @RequestBody IntegracaoRequest req) {
        return service.definir(atual.id(), IntegracaoService.tipo(tipo), req);
    }

    @DeleteMapping("/{tipo}/conexao")
    public IntegracaoResponse desconectar(@PathVariable String tipo) {
        return service.desconectar(atual.id(), IntegracaoService.tipo(tipo));
    }

    @PostMapping("/{tipo}/teste")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void testar(@PathVariable String tipo) {
        service.testar(atual.id(), IntegracaoService.tipo(tipo));
    }

    @PostMapping("/telegram/vinculo")
    public Map<String, String> vincularTelegram() {
        return Map.of("link", service.vincularTelegram(atual.id()));
    }

    /** O front abre a URL devolvida; o estado fica na sessão para conferir no retorno (contra CSRF no OAuth). */
    @PostMapping("/google/conexao")
    public Map<String, String> conectarGoogle(HttpSession sessao) {
        String[] urlEEstado = service.iniciarGoogle();
        sessao.setAttribute(ESTADO_GOOGLE, urlEEstado[1]);
        return Map.of("url", urlEEstado[0]);
    }

    /** Para onde o Google manda o navegador depois do consentimento; volta para o app com o resultado. */
    @GetMapping("/google/retorno")
    public RedirectView retornoGoogle(@RequestParam(required = false) String code, @RequestParam(required = false) String state,
                                      @RequestParam(required = false) String error, HttpSession sessao) {
        Object esperado = sessao.getAttribute(ESTADO_GOOGLE);
        sessao.removeAttribute(ESTADO_GOOGLE);
        String resultado;
        if (error != null || code == null || esperado == null || !esperado.equals(state)) {
            resultado = "erro";
        } else {
            try {
                service.concluirGoogle(atual.id(), code);
                resultado = "conectado";
            } catch (RuntimeException e) {
                log.warn("Google Agenda: não foi possível concluir a conexão ({})", e.getMessage());
                resultado = "erro";
            }
        }
        return new RedirectView(appUrl + "/?google=" + resultado + "#/plugins");
    }
}
