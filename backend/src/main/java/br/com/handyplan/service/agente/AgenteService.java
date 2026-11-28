package br.com.handyplan.service.agente;

import br.com.handyplan.domain.MensagemAgente;
import br.com.handyplan.domain.PapelMensagem;
import br.com.handyplan.dto.MensagemAgenteResponse;
import br.com.handyplan.dto.RespostaAgenteResponse;
import br.com.handyplan.repository.MensagemAgenteRepository;
import br.com.handyplan.repository.UsuarioRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.ZoneId;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;

/**
 * Handy, o assistente de planejamento semanal: guarda a conversa e entrega cada mensagem ao {@link AgenteLocal},
 * que entende comandos de agenda em português sem IA externa (sem chave, sem custo, responde na hora).
 */
@Service
public class AgenteService {

    private static final int LIMITE_CONTEUDO = 4000; // coluna mensagens_agente.conteudo

    private final MensagemAgenteRepository mensagens;
    private final UsuarioRepository usuarios;
    private final AgenteLocal local;

    public AgenteService(MensagemAgenteRepository mensagens, UsuarioRepository usuarios, AgenteLocal local) {
        this.mensagens = mensagens;
        this.usuarios = usuarios;
        this.local = local;
    }

    public List<MensagemAgenteResponse> historico(Long usuarioId) {
        return recentes(usuarioId).stream().map(MensagemAgenteResponse::de).toList();
    }

    @Transactional
    public void limpar(Long usuarioId) {
        mensagens.deleteByUsuarioId(usuarioId);
    }

    public RespostaAgenteResponse conversar(Long usuarioId, String conteudo) {
        ZoneId fuso = ZoneId.of(usuarios.findById(usuarioId).orElseThrow().getFusoHorario());
        AgenteLocal.Resultado r = local.responder(usuarioId, fuso, juntarComAPergunta(usuarioId, conteudo));

        salvar(usuarioId, PapelMensagem.USUARIO, conteudo);
        MensagemAgente salva = salvar(usuarioId, PapelMensagem.AGENTE, r.texto());
        return new RespostaAgenteResponse(
                new MensagemAgenteResponse(salva.getId(), salva.getPapel(), r.texto(), salva.getCriadoEm()),
                r.agendaAlterada(), r.tarefaCriadaId());
    }

    /** Se o Handy acabou de perguntar algo ("Que horas?"), a resposta ("às 7h") completa o pedido anterior. */
    private String juntarComAPergunta(Long usuarioId, String conteudo) {
        List<MensagemAgente> lista = recentes(usuarioId);
        if (lista.size() < 2) return conteudo;
        MensagemAgente ultima = lista.get(lista.size() - 1);
        MensagemAgente pedido = lista.get(lista.size() - 2);
        if (ultima.getPapel() == PapelMensagem.AGENTE && pedido.getPapel() == PapelMensagem.USUARIO && AgenteLocal.ehPergunta(ultima.getConteudo())) {
            return pedido.getConteudo() + " " + conteudo;
        }
        return conteudo;
    }

    private List<MensagemAgente> recentes(Long usuarioId) {
        List<MensagemAgente> lista = new ArrayList<>(mensagens.findTop40ByUsuarioIdOrderByIdDesc(usuarioId));
        Collections.reverse(lista);
        return lista;
    }

    private MensagemAgente salvar(Long usuarioId, PapelMensagem papel, String conteudo) {
        MensagemAgente m = new MensagemAgente();
        m.setUsuario(usuarios.getReferenceById(usuarioId));
        m.setPapel(papel);
        m.setConteudo(conteudo.length() > LIMITE_CONTEUDO ? conteudo.substring(0, LIMITE_CONTEUDO) : conteudo);
        return mensagens.save(m);
    }
}
