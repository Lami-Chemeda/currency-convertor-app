import React, { useState, useEffect } from "react";
import {
  Text,
  View,
  Button,
  StyleSheet,
  Picker,
  TouchableOpacity,
  Dimensions,
} from "react-native";

export default function AdvancedCurrencyConverter() {
  const [amount, setAmount] = useState("");
  const [currencyFrom, setCurrencyFrom] = useState("USD");
  const [currencyTo, setCurrencyTo] = useState("EUR");
  const [exchangeRates, setExchangeRates] = useState({});
  const [isResultDisplayed, setIsResultDisplayed] = useState(false); // Flag to track if result is displayed

  useEffect(() => {
    const fetchExchangeRates = async () => {
      try {
        const response = await fetch(
          "https://api.exchangerate-api.com/v4/latest/USD"
        );
        const data = await response.json();
        setExchangeRates(data.rates);
      } catch (error) {
        console.error("Error fetching exchange rates:", error);
      }
    };

    fetchExchangeRates();
  }, []);

  const handleConvert = () => {
    const amountNum = parseFloat(amount);
    if (!isNaN(amountNum)) {
      let conversionRate = exchangeRates[currencyTo];

      // If converting from non-USD to USD, reverse the rate
      if (currencyFrom !== "USD" && currencyTo === "USD") {
        conversionRate = 1 / exchangeRates[currencyFrom];
      }

      // If converting from USD to a non-USD currency
      if (currencyFrom === "USD" && currencyTo !== "USD") {
        conversionRate = exchangeRates[currencyTo];
      }

      if (conversionRate) {
        const result = (amountNum * conversionRate).toFixed(2);
        setAmount(result); // Replace input with the converted value
        setIsResultDisplayed(true); // Mark result as displayed
      } else {
        setAmount("Error");
      }
    } else {
      setAmount("Invalid");
    }
  };

  const handleNumberPress = (num) => {
    setAmount((prev) => {
      // Clear the result if the user starts typing a new number
      if (isResultDisplayed) {
        setIsResultDisplayed(false); // Reset the result flag
        return num === "." ? "0." : num; // Start with "0." if "." is pressed
      }

      // Prevent multiple decimals
      if (num === "." && prev.includes(".")) return prev;
      return prev + num;
    });
  };

  const handleClear = () => {
    setAmount("");
    setIsResultDisplayed(false); // Reset the result flag
  };

  // Get screen width and height
  const { width, height } = Dimensions.get("window");

  return (
    <View style={[styles.outerContainer, { width, height }]}>
      <View style={styles.calculatorContainer}>
        <Text style={styles.header}>Currency Converter App</Text>

        {/* Display Screen */}
        <View style={styles.display}>
          <Text style={styles.displayText}>{amount || "0"}</Text>
        </View>

        {/* Number Buttons */}
        <View style={styles.buttonGrid}>
          {["7", "8", "9", "4", "5", "6", "1", "2", "3", "0", ".", "C"].map(
            (key) => (
              <TouchableOpacity
                key={key}
                style={styles.button}
                onPress={() =>
                  key === "C" ? handleClear() : handleNumberPress(key)
                }
              >
                <Text style={styles.buttonText}>{key}</Text>
              </TouchableOpacity>
            )
          )}
        </View>

        {/* Currency Selection */}
        <View style={styles.pickerContainer}>
          <Text style={styles.label}>From:</Text>
          <Picker
            selectedValue={currencyFrom}
            onValueChange={(itemValue) => setCurrencyFrom(itemValue)}
            style={styles.picker}
          >
            {Object.keys(exchangeRates).map((currency) => (
              <Picker.Item key={currency} label={currency} value={currency} />
            ))}
          </Picker>

          <Text style={styles.label}>To:</Text>
          <Picker
            selectedValue={currencyTo}
            onValueChange={(itemValue) => setCurrencyTo(itemValue)}
            style={styles.picker}
          >
            {Object.keys(exchangeRates).map((currency) => (
              <Picker.Item key={currency} label={currency} value={currency} />
            ))}
          </Picker>
        </View>

        {/* Convert Button */}
        <Button title="Convert" onPress={handleConvert} color="#FF5733" />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  outerContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "dark",
  },
  calculatorContainer: {
    width: "65%", // Use percentage for width instead of fixed value
    maxWidth: 360, // Optional, set a max width to avoid over-stretching
    height: "85%", // Flexible height
    backgroundColor: "green",
    borderRadius: 10,
    padding: 10,
    alignItems: "center",
    justifyContent: "space-evenly",
    elevation: 10,
  },
  header: {
    fontSize: 20,
    color: "#fff",
    marginBottom: 10,
  },
  display: {
    width: "97%",
    height: 60,
    backgroundColor: "white",
    justifyContent: "center",
    alignItems: "flex-end",
    borderRadius: 5,
    paddingHorizontal: 10,
  },
  displayText: {
    fontSize: 24,
    color: "blue",
    fontWeight: "bold",
  },
  buttonGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-evenly",
  },
  button: {
    width: "29%", // Percentage-based width for responsiveness
    height: 50,
    backgroundColor: "yellow",
    justifyContent: "center",
    alignItems: "center",
    margin: 7,
    borderRadius: 2,
  },
  buttonText: {
    fontSize: 28,
    color: "orange",
    fontWeight: "bold",
  },
  pickerContainer: {
    width: "100%",
    marginVertical: 10,
  },
  picker: {
    width: "80%",
    backgroundColor: "white",
    borderRadius: 5,
    marginVertical: 5,
  },
  label: {
    fontSize: 30,
    color: "white",
    fontWeight: "bold",
  },
});
