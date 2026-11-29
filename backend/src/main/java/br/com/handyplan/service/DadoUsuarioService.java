package br.com.handyplan.service;

import br.com.handyplan.domain.DadoUsuario;
import br.com.handyplan.domain.Usuario;
import br.com.handyplan.dto.DadoUsuarioRequest;
import br.com.handyplan.exception.ConflitoException;
import br.com.handyplan.exception.NaoAutenticadoException;
import br.com.handyplan.exception.RequisicaoInvalidaException;
import br.com.handyplan.repository.DadoUsuarioRepository;
import br.com.handyplan.repository.UsuarioRepository;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.OffsetDateTime;
import java.util.LinkedHashMap;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.regex.Pattern;

@Service
@Transactional
public class DadoUsuarioService {

    static final int MAXIMO_POR_USUARIO = 40;
    static final long COTA_CONTA = 10_000_000L;
    static final long COTA_VISITANTE = 3_000_000L;
    static final long TETO_GLOBAL_VISITANTES = 500_000_000L;
    private static final Pattern CHAVE_VALIDA = Pattern.compile("^handyplan-[a-z-]{1,50}$");
    /** Finance data stays on the user's device. Reading and deleting stay open so the app can move older copies. */
    private static final Set<String> DEVICE_ONLY_KEYS = Set.of("handyplan-financas", "handyplan-fixas");

    private final DadoUsuarioRepository dados;
    private final UsuarioRepository usuarios;

    public DadoUsuarioService(DadoUsuarioRepository dados, UsuarioRepository usuarios) {
        this.dados = dados;
        this.usuarios = usuarios;
    }

    @Transactional(readOnly = true)
    public Map<String, String> listar(Long usuarioId) {
        Map<String, String> resultado = new LinkedHashMap<>();
        dados.findByUsuarioId(usuarioId).forEach(d -> resultado.put(d.getChave(), d.getValor()));
        return resultado;
    }

    public void gravar(Long usuarioId, String chave, String valor) {
        validarChave(chave);
        if (DEVICE_ONLY_KEYS.contains(chave)) {
            throw new RequisicaoInvalidaException("Os dados de finanças ficam só no seu aparelho e não são salvos no servidor");
        }
        Usuario usuario = usuarios.travarPorId(usuarioId)
                .orElseThrow(() -> new NaoAutenticadoException("Faça login para continuar"));
        DadoUsuario dado = dados.findByUsuarioIdAndChave(usuarioId, chave).orElse(null);
        validarCota(usuario, chave, valor, dado);
        if (dado == null) {
            if (dados.countByUsuarioId(usuarioId) >= MAXIMO_POR_USUARIO) {
                throw new RequisicaoInvalidaException("Limite de " + MAXIMO_POR_USUARIO + " chaves de dados por usuário");
            }
            dado = new DadoUsuario();
            dado.setUsuario(usuario);
            dado.setChave(chave);
        }
        dado.setValor(valor);
        dado.setAtualizadoEm(OffsetDateTime.now());
        try {
            dados.saveAndFlush(dado);
        } catch (DataIntegrityViolationException e) {
            throw new ConflitoException("Outra gravação desta chave aconteceu ao mesmo tempo. Tente de novo.");
        }
    }

    private void validarCota(Usuario usuario, String chave, String valor, DadoUsuario atual) {
        if (valor.length() > DadoUsuarioRequest.MAXIMO_CARACTERES_POR_CHAVE) {
            throw new RequisicaoInvalidaException("Valor grande demais para uma chave");
        }
        long cota = usuario.isVisitante() ? COTA_VISITANTE : COTA_CONTA;
        if (dados.somaDosCaracteresExceto(usuario.getId(), chave) + valor.length() > cota) {
            throw new RequisicaoInvalidaException("Seus dados passaram do espaço disponível ("
                    + String.format(Locale.forLanguageTag("pt-BR"), "%,d", cota) + " caracteres no total). Apague algo antes de salvar.");
        }
        if (usuario.isVisitante()) {
            long tamanhoAtual = atual == null ? 0 : atual.getValor().length();
            if (dados.somaDosCaracteresDeVisitantes() - tamanhoAtual + valor.length() > TETO_GLOBAL_VISITANTES) {
                throw new RequisicaoInvalidaException("O espaço para visitantes está cheio no momento. Crie uma conta para salvar seus dados.");
            }
        }
    }

    public void apagar(Long usuarioId, String chave) {
        validarChave(chave);
        dados.apagar(usuarioId, chave);
    }

    private static void validarChave(String chave) {
        if (!CHAVE_VALIDA.matcher(chave).matches()) {
            throw new RequisicaoInvalidaException("Chave inválida");
        }
    }
}
