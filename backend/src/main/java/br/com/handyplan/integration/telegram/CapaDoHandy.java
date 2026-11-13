package br.com.handyplan.integration.telegram;

import javax.imageio.ImageIO;
import java.awt.Color;
import java.awt.Font;
import java.awt.Graphics2D;
import java.awt.RenderingHints;
import java.awt.image.BufferedImage;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.UncheckedIOException;

/**
 * Capa das mensagens de resumo no Telegram: fundo azul do Handy, o mascote à esquerda e o nome à direita,
 * como na abertura do site. Desenhada uma vez (Java2D, sem servidor gráfico) e reaproveitada.
 */
public final class CapaDoHandy {

    private static final Color AZUL = new Color(0x2563EB);
    private static final int LARGURA = 1200;
    private static final int ALTURA = 520;
    private static volatile byte[] png;

    private CapaDoHandy() {
    }

    public static byte[] png() {
        byte[] p = png;
        if (p == null) {
            synchronized (CapaDoHandy.class) {
                if (png == null) png = desenhar();
                p = png;
            }
        }
        return p;
    }

    private static byte[] desenhar() {
        try (InputStream in = CapaDoHandy.class.getResourceAsStream("/email/handy.png")) {
            if (in == null) throw new IllegalStateException("Imagem do Handy não encontrada");
            BufferedImage mao = ImageIO.read(in);
            BufferedImage capa = new BufferedImage(LARGURA, ALTURA, BufferedImage.TYPE_INT_RGB);
            Graphics2D g = capa.createGraphics();
            g.setRenderingHint(RenderingHints.KEY_ANTIALIASING, RenderingHints.VALUE_ANTIALIAS_ON);
            g.setRenderingHint(RenderingHints.KEY_TEXT_ANTIALIASING, RenderingHints.VALUE_TEXT_ANTIALIAS_ON);
            g.setRenderingHint(RenderingHints.KEY_INTERPOLATION, RenderingHints.VALUE_INTERPOLATION_BICUBIC);
            g.setColor(AZUL);
            g.fillRect(0, 0, LARGURA, ALTURA);

            Font fonte = new Font(Font.SERIF, Font.PLAIN, 150);
            g.setFont(fonte);
            int larguraNome = g.getFontMetrics().stringWidth("Handy");
            int alturaMao = 300;
            int larguraMao = mao.getWidth() * alturaMao / mao.getHeight();
            int espaco = 36;
            // O conjunto (mão + nome) fica centralizado na capa
            int x = (LARGURA - (larguraMao + espaco + larguraNome)) / 2;
            g.drawImage(mao, x, (ALTURA - alturaMao) / 2, larguraMao, alturaMao, null);
            g.setColor(Color.WHITE);
            int base = ALTURA / 2 + g.getFontMetrics().getAscent() / 2 - 18;
            g.drawString("Handy", x + larguraMao + espaco, base);
            g.dispose();

            ByteArrayOutputStream saida = new ByteArrayOutputStream();
            ImageIO.write(capa, "png", saida);
            return saida.toByteArray();
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        }
    }
}
